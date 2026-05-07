(function (root) {
  const tests = [];
  const results = { pass: 0, fail: 0 };

  root.test = function (name, fn) {
    tests.push({ name, fn });
  };

  root.assert = function (condition, message) {
    if (!condition) throw new Error(message || 'Assertion failed');
  };

  root.assertEqual = function (actual, expected, message) {
    if (actual !== expected) {
      throw new Error(
        (message || 'assertEqual failed') +
        ': expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual)
      );
    }
  };

  root.assertDeepEqual = function (actual, expected, message) {
    const a = JSON.stringify(actual);
    const e = JSON.stringify(expected);
    if (a !== e) {
      throw new Error(
        (message || 'assertDeepEqual failed') + ': expected ' + e + ', got ' + a
      );
    }
  };

  root.runTests = function (mountId) {
    const mount = document.getElementById(mountId);
    while (mount.firstChild) mount.removeChild(mount.firstChild);
    tests.forEach(({ name, fn }) => {
      const li = document.createElement('li');
      try {
        fn();
        li.textContent = '✓ ' + name;
        li.style.color = '#10b981';
        results.pass++;
      } catch (e) {
        li.textContent = '✗ ' + name + ' — ' + e.message;
        li.style.color = '#ef4444';
        results.fail++;
      }
      mount.appendChild(li);
    });
    const summary = document.createElement('div');
    summary.style.marginTop = '16px';
    summary.style.fontWeight = '700';
    summary.textContent = results.pass + ' passed, ' + results.fail + ' failed';
    mount.appendChild(summary);
  };
})(window);
