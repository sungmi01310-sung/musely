import {
  BadGatewayException,
  GatewayTimeoutException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AiJobNotFoundError } from './ai.client.js';
import type { AiCreateJobRequest } from './ai.types.js';
import { HttpAiClient } from './http-ai.client.js';
import { MockAiClient } from './mock-ai.client.js';

const request: AiCreateJobRequest = {
  profileId: 'prf_1',
  track: 'both',
  skinType: 'combination',
  concerns: ['acne'],
  avoidIngredients: [],
  currentActives: [],
  preferredScentFamilies: ['musk'],
  occasion: null,
};

describe('MockAiClient', () => {
  it('Job을 만들고 완료 결과를 돌려준다', async () => {
    const client = new MockAiClient(0);
    const { jobId, status } = await client.createJob(request);
    expect(status).toBe('PENDING');
    const job = await client.getJob(jobId);
    expect(job.status).toBe('DONE');
    expect(job.result?.cosmetic.length).toBeGreaterThan(0);
  });

  it('기피 성분이 든 후보는 완화 없이 제외한다', async () => {
    const client = new MockAiClient(0);
    const { jobId } = await client.createJob({
      ...request,
      avoidIngredients: ['alcohol', 'fragrance'],
    });
    const job = await client.getJob(jobId);
    const ids = [
      ...(job.result?.cosmetic ?? []),
      ...(job.result?.fragrance ?? []),
    ].map((c) => c.itemId);
    expect(ids).not.toContain('sample-cos-02'); // 알코올 포함
    expect(job.result?.fragrance).toEqual([]); // 모든 샘플 향수에 향료 포함
    expect(job.result?.relaxationLevel).toBe(0);
  });

  it('향수 전용 요청은 성분 조합 검수를 생략(skipped)한다', async () => {
    const client = new MockAiClient(0);
    const { jobId } = await client.createJob({
      ...request,
      track: 'fragrance',
    });
    const job = await client.getJob(jobId);
    expect(job.steps.find((s) => s.key === 'conflict')?.status).toBe('skipped');
    expect(job.result?.cosmetic).toEqual([]);
  });

  it('없는 Job은 AiJobNotFoundError', async () => {
    await expect(new MockAiClient(0).getJob('nope')).rejects.toBeInstanceOf(
      AiJobNotFoundError,
    );
  });
});

describe('HttpAiClient', () => {
  const client = new HttpAiClient('http://ai.local/', 1000);
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterAll(() => vi.unstubAllGlobals());

  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status });

  it('POST /jobs 로 요청하고 jobId를 돌려준다', async () => {
    fetchMock.mockResolvedValue(
      json(202, { jobId: 'ai_1', status: 'PENDING' }),
    );
    await expect(client.createJob(request)).resolves.toEqual({
      jobId: 'ai_1',
      status: 'PENDING',
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://ai.local/jobs');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(request);
  });

  it('선택 필드가 없어도 기본값으로 정규화한다', async () => {
    fetchMock.mockResolvedValue(
      json(200, { jobId: 'ai_1', status: 'RUNNING' }),
    );
    await expect(client.getJob('ai_1')).resolves.toEqual({
      jobId: 'ai_1',
      status: 'RUNNING',
      steps: [],
      result: null,
      error: null,
      elapsedMs: 0,
    });
  });

  it('연결 실패 → 503', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    await expect(client.getJob('ai_1')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('시간 초과 → 504', async () => {
    fetchMock.mockRejectedValue(new DOMException('timeout', 'TimeoutError'));
    await expect(client.getJob('ai_1')).rejects.toBeInstanceOf(
      GatewayTimeoutException,
    );
  });

  it('5xx · 이상한 응답 → 502', async () => {
    fetchMock.mockResolvedValueOnce(json(500, { detail: 'boom' }));
    await expect(client.getJob('ai_1')).rejects.toBeInstanceOf(
      BadGatewayException,
    );
    fetchMock.mockResolvedValueOnce(json(200, { hello: 'world' }));
    await expect(client.getJob('ai_1')).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('GET /jobs/{id} 404 → AiJobNotFoundError', async () => {
    fetchMock.mockResolvedValue(json(404, { detail: 'not found' }));
    await expect(client.getJob('ai_9')).rejects.toBeInstanceOf(
      AiJobNotFoundError,
    );
  });
});
