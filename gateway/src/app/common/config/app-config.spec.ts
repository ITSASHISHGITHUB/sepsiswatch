import { normalizeServiceUrl } from './app-config';

describe('normalizeServiceUrl', () => {
  it('keeps full URLs and strips trailing slash', () => expect(normalizeServiceUrl('http://localhost:8300/')).toBe('http://localhost:8300'));
  it('turns a bare Render name into an https onrender URL', () => expect(normalizeServiceUrl('sepsiswatch-api')).toBe('https://sepsiswatch-api.onrender.com'));
  it('adds https to a dotted host', () => expect(normalizeServiceUrl('api.example.com')).toBe('https://api.example.com'));
});
