import { serve } from './serve.js';

export default {
  fetch(request, env) {
    if (
      !['127.0.0.1', 'localhost', '[::1]'].includes(
        new URL(request.url).hostname,
      )
    )
      return new Response('Local development only.', { status: 403 });
    return serve(request, env);
  },
};
