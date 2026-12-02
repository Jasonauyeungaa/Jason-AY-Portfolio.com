import {
  env,
  pipeline,
  TextStreamer
} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0';

const MODEL = {
  task: 'text-generation',
  id: 'onnx-community/Qwen3-0.6B-ONNX',
  revision: '558750086ed49d78cb701ed6fa85af33fd16453f',
  device: 'webgpu',
  dtype: 'q4f16'
};

// One runtime, two asset origins: local development uses the model vault kept
// outside website/, while GitHub Pages downloads the same pinned revision from
// the model repository. Neither path starts before explicit Alive Mode opt-in.
const localDevelopment = ['127.0.0.1', 'localhost'].includes(self.location.hostname);
env.allowRemoteModels = !localDevelopment;
env.allowLocalModels = localDevelopment;
if (localDevelopment) env.localModelPath = new URL('/local-models/', self.location.origin).href;
env.useBrowserCache = true;

let model = null;
let loading = null;
let activeRequest = null;

const send = (message) => self.postMessage(message);
send({ type: 'booted', transformersVersion: env.version });

const safeError = (error) => {
  const message = String(error?.message || error || 'Unknown model error');
  if (/out of memory|allocation|buffer/i.test(message)) return 'This device ran out of memory while preparing the model.';
  if (/fetch|network|download/i.test(message)) return 'The model download was interrupted. Check the connection and try again.';
  if (/webgpu|gpu|adapter/i.test(message)) return 'WebGPU could not start. The lightweight hybrid mode is still available.';
  return 'Alive Mode could not start. Rule-based JASE is still available.';
};

const disposeModel = async () => {
  activeRequest = null;
  if (model?.dispose) await model.dispose();
  model = null;
  loading = null;
};

const loadModel = async () => {
  if (model) return model;
  if (loading) return loading;

  send({ type: 'phase', phase: 'download', mode: 'alive' });
  loading = pipeline(MODEL.task, MODEL.id, {
    device: MODEL.device,
    dtype: MODEL.dtype,
    revision: MODEL.revision,
    progress_callback: (progress) => send({ type: 'progress', mode: 'alive', progress })
  }).then((pipe) => {
    model = pipe;
    loading = null;
    send({ type: 'ready', mode: 'alive', model: MODEL.id, revision: MODEL.revision });
    return model;
  }).catch((error) => {
    loading = null;
    send({ type: 'error', stage: 'load', mode: 'alive', message: safeError(error), detail: String(error?.stack || error) });
    throw error;
  });
  return loading;
};

const cleanOutput = (text) => String(text || '')
  .replace(/<think>[\s\S]*?<\/think>/gi, '')
  .replace(/<\/?think>/gi, '')
  .trim();

const generate = async ({ requestId, messages }) => {
  const generator = await loadModel();
  activeRequest = requestId;
  let output = '';
  try {
    const streamer = new TextStreamer(generator.tokenizer, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: (token) => {
        if (activeRequest !== requestId) return;
        output += token;
        send({ type: 'token', requestId, token });
      }
    });
    await generator(messages, {
      max_new_tokens: 56,
      do_sample: false,
      repetition_penalty: 1.06,
      enable_thinking: false,
      streamer
    });
    if (activeRequest === requestId) send({ type: 'complete', requestId, text: cleanOutput(output) });
  } catch (error) {
    if (activeRequest === requestId) send({ type: 'error', stage: 'generate', requestId, message: safeError(error), detail: String(error?.stack || error) });
  } finally {
    if (activeRequest === requestId) activeRequest = null;
  }
};

self.addEventListener('message', async (event) => {
  const data = event.data || {};
  if (data.type === 'load') {
    try { await loadModel(); } catch (_) { /* error already posted */ }
    return;
  }
  if (data.type === 'generate') {
    await generate(data);
    return;
  }
  if (data.type === 'cancel') {
    activeRequest = null;
    return;
  }
  if (data.type === 'dispose') {
    await disposeModel();
    send({ type: 'disposed' });
  }
});
