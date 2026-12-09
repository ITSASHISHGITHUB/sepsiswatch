import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createServer, Server } from 'node:http';
import request from 'supertest';
import { AppModule } from '../src/app/app.module';
import { ReplaySource } from '../src/app/modules/patients/replay-source';
import { setupApp } from '../src/app/setup';

type Route = { status: number; body: unknown } | 'drop';
/** Stub FastAPI: routes are registered per test as `METHOD path` -> reply. */
const routes = new Map<string, Route>();
const seen: { key: string; body: string }[] = [];
const reply = (key: string, r: Route) => routes.set(key, r);

describe('Gateway (e2e, AI service stubbed with a local HTTP server)', () => {
  let app: INestApplication;
  let stub: Server;
  const login = async (username: string, password: string) =>
    (await request(app.getHttpServer()).post('/auth/login').send({ username, password })).body.access_token as string;

  beforeAll(async () => {
    stub = createServer((req, res) => {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        const key = `${req.method} ${req.url}`;
        seen.push({ key, body });
        const r = routes.get(key);
        if (r === 'drop') return req.socket.destroy();
        res.writeHead(r?.status ?? 404, { 'Content-Type': 'application/json' }).end(JSON.stringify(r?.body ?? {}));
      });
    });
    await new Promise<void>((ok) => stub.listen(0, '127.0.0.1', ok));
    process.env.AI_SERVICE_URL = `http://127.0.0.1:${(stub.address() as { port: number }).port}`;
    process.env.JWT_SECRET = 'test-secret';
    const mod = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ReplaySource)
      .useValue({ load: async () => [{ hour: 0, threshold: 0.7, patients: [{ patient_id: 'p1', hour: 0, risk: 0.9, alert: true, septic_label: 0, vitals: { HR: 100 } }] }, ] })
      .compile();
    app = setupApp(mod.createNestApplication());
    await app.init();
  });
  afterAll(async () => { await app.close(); stub.close(); });
  afterEach(() => routes.clear());

  it('rejects unauthenticated and invalid login', async () => {
    await request(app.getHttpServer()).get('/patients').expect(401);
    await request(app.getHttpServer()).post('/auth/login').send({ username: 'admin', password: 'bad' }).expect(401);
    await request(app.getHttpServer()).post('/auth/login').send({ username: 'admin' }).expect(400);
  });

  it('lists patients from replay data', async () => {
    const t = await login('clinician', 'clinician-demo');
    const res = await request(app.getHttpServer()).get('/patients').set('Authorization', `Bearer ${t}`).expect(200);
    expect(res.body.patients[0]).toMatchObject({ patient_id: 'p1', alert_hour: 0 });
    await request(app.getHttpServer()).get('/patients/nope').set('Authorization', `Bearer ${t}`).expect(404);
  });

  it('proxies /scores', async () => {
    reply('POST /score', { status: 200, body: { risk: [0.3], threshold: 0.7, alert: false } });
    const t = await login('clinician', 'clinician-demo');
    const res = await request(app.getHttpServer()).post('/scores').set('Authorization', `Bearer ${t}`).send({ rows: [{ HR: 90 }] }).expect(200);
    expect(res.body.alert).toBe(false);
    expect(JSON.parse(seen.find((x) => x.key === 'POST /score')!.body)).toEqual({ rows: [{ HR: 90 }] });
  });

  it('explains an alert, audits the view, and restricts audit/results to admin', async () => {
    reply('POST /explain', { status: 200, body: { note: 'Decision support only.', risk: 0.9, drivers: [] } });
    reply('GET /results', { status: 200, body: { xgboost: { auroc: 0.9 } } });
    const clin = await login('clinician', 'clinician-demo');
    const admin = await login('admin', 'admin-demo');
    const h = (t: string) => ({ Authorization: `Bearer ${t}` });

    const ex = await request(app.getHttpServer()).post('/alerts/explain').set(h(clin)).send({ patient_id: 'p1', hour: 3 }).expect(200);
    expect(ex.body.note).toContain('Decision support');
    await request(app.getHttpServer()).post('/alerts/explain').set(h(clin)).send({ patient_id: '../x', hour: 3 }).expect(400);

    await request(app.getHttpServer()).get('/results').set(h(clin)).expect(403);
    await request(app.getHttpServer()).get('/audit').set(h(clin)).expect(403);
    await request(app.getHttpServer()).get('/results').set(h(admin)).expect(200);

    const audit = await request(app.getHttpServer()).get('/audit').set(h(admin)).expect(200);
    expect(audit.body.map((e: { action: string }) => e.action)).toEqual(expect.arrayContaining(['alert.view', 'results.raw']));
    expect(audit.body.find((e: { action: string }) => e.action === 'alert.view')).toMatchObject({ user: 'clinician', patientId: 'p1', hour: 3 });
  });

  it('returns 502 when the AI service is down', async () => {
    reply('POST /score', 'drop');
    const t = await login('clinician', 'clinician-demo');
    await request(app.getHttpServer()).post('/scores').set('Authorization', `Bearer ${t}`).send({ rows: [{ HR: 1 }] }).expect(502);
  });
});
