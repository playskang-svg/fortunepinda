// 운세핀다 허브: 정적 파일은 ASSETS 가 처리한다. Worker 는 http → https 이동과 예외 상황만 맡는다.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === 'http:' && url.hostname === 'fortune.pinda.kr') {
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    try {
      if (url.pathname === '/') return await env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
      return await env.ASSETS.fetch(request);
    } catch (e) {
      return new Response('잠시 후 다시 시도해 주세요.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
  }
};
