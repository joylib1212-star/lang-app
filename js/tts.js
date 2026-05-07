(function (root) {
  const NS = root.LangApp = root.LangApp || {};

  const synth = root.speechSynthesis;
  let currentUtterance = null;

  function isSupported() {
    return typeof synth !== 'undefined';
  }

  function getVoices() {
    return isSupported() ? synth.getVoices() : [];
  }

  function hasVoiceFor(langCode) {
    return getVoices().some(function (v) {
      return v.lang && v.lang.toLowerCase().startsWith(langCode.toLowerCase().slice(0, 2));
    });
  }

  function pickVoice(langCode) {
    const voices = getVoices();
    return voices.find(function (v) { return v.lang && v.lang.toLowerCase() === langCode.toLowerCase(); })
        || voices.find(function (v) { return v.lang && v.lang.toLowerCase().startsWith(langCode.toLowerCase().slice(0, 2)); })
        || null;
  }

  function speak(text, langCode, rate) {
    return new Promise(function (resolve, reject) {
      if (!isSupported()) { resolve(); return; }
      stop();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = langCode;
      u.rate = rate || 1.0;
      const v = pickVoice(langCode);
      if (v) u.voice = v;
      u.onend = function () { currentUtterance = null; resolve(); };
      u.onerror = function (e) { currentUtterance = null; reject(e); };
      currentUtterance = u;
      synth.speak(u);
    });
  }

  function stop() {
    if (!isSupported()) return;
    synth.cancel();
    currentUtterance = null;
  }

  if (isSupported()) {
    synth.getVoices();
    synth.onvoiceschanged = function () { /* warm voices cache */ };
  }

  window.addEventListener('beforeunload', function () {
    try { if (synth) synth.cancel(); } catch (e) {}
  });

  NS.tts = {
    isSupported: isSupported,
    hasVoiceFor: hasVoiceFor,
    speak: speak,
    stop: stop,
    pickVoice: pickVoice
  };
})(window);
