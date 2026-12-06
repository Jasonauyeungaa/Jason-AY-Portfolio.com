(() => {
  const script = document.currentScript;
  const modelUrl = script?.src
    ? new URL('../data/dot-intent-model.json', script.src)
    : new URL('assets/data/dot-intent-model.json', document.baseURI);
  modelUrl.searchParams.set('v', script ? new URL(script.src).searchParams.get('v') || '1' : '1');
  let loadingModel;

  function loadModel() {
    if (loadingModel) return loadingModel;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 650);
    loadingModel = fetch(modelUrl, { signal: controller.signal, credentials: 'same-origin', mode: 'same-origin' })
      .then(response => response.ok ? response.json() : null)
      .then(model => {
        if (model?.version !== 1 || !Array.isArray(model.topics) || !model.weights || !(model.temperature > 0)) return null;
        return model;
      })
      .catch(() => null)
      .finally(() => clearTimeout(timeout))
      .then(model => {
        if (!model) loadingModel = undefined;
        return model;
      });
    return loadingModel;
  }

  function normalize(text) {
    return text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  function ngrams(text) {
    const features = new Set();
    for (const token of text.split(' ')) {
      const word = Array.from('^' + token + '$');
      for (const size of [2, 3, 4]) {
        for (let start = 0; start <= word.length - size; start++) {
          features.add(word.slice(start, start + size).join(''));
        }
      }
    }
    return features;
  }

  async function predict(text) {
    if (typeof text !== 'string' || text.length > 320 || modelUrl.protocol === 'file:') return null;
    const query = normalize(text);
    if (query.length < 5 || !/\p{L}/u.test(query)) return null;
    const model = await loadModel();
    if (!model) return null;

    const scores = Array(model.topics.length).fill(0);
    let evidence = 0;
    for (const feature of ngrams(query)) {
      if (!Object.hasOwn(model.weights, feature)) continue;
      const weights = model.weights[feature];
      evidence++;
      scores.forEach((_, index) => { scores[index] += weights[index]; });
    }
    if (evidence < model.minFeatures) return null;

    const scale = model.weightScale * Math.sqrt(evidence) * model.temperature;
    const peak = Math.max(...scores);
    const ranked = scores.map((score, index) => ({
      topic: model.topics[index], weight: Math.exp((score - peak) / scale)
    })).sort((a, b) => b.weight - a.weight);
    const total = ranked.reduce((sum, item) => sum + item.weight, 0);
    const [top, second] = ranked;
    const confidence = top.weight / total;
    if (top.topic === 'other' || confidence < model.threshold || (top.weight - second.weight) / total < model.margin) return null;
    return { topic: top.topic, confidence };
  }

  window.JasonDotIntent = { predict };
})();
