// 잔소리 예보 화면 동작 (서버 연결 전 데모용)
// data-* 속성만 보고 동작하므로, 화면 HTML에 속성을 붙이면 같은 동작을 재사용할 수 있다.
(function () {
  'use strict';

  // 1) 체크박스: [data-check] 버튼을 누르면 완료/취소
  function updateCounts() {
    document.querySelectorAll('[data-check-scope]').forEach(function (scope) {
      var checks = scope.querySelectorAll('[data-check]');
      var done = scope.querySelectorAll('[data-check][aria-pressed="true"]').length;
      var total = checks.length;

      scope.querySelectorAll('[data-done-count]').forEach(function (el) { el.textContent = done; });
      scope.querySelectorAll('[data-progress-bar]').forEach(function (el) {
        el.style.width = total ? Math.round((done / total) * 100) + '%' : '0%';
      });
    });

    // 홈: 오늘 할 일을 다 하면 연속 기록 +1
    document.querySelectorAll('[data-streak]').forEach(function (el) {
      var base = Number(el.getAttribute('data-streak'));
      var scope = document.querySelector('[data-check-scope="today"]');
      if (!scope) return;
      var all = scope.querySelectorAll('[data-check]').length;
      var done = scope.querySelectorAll('[data-check][aria-pressed="true"]').length;
      el.textContent = all && done === all ? base + 1 : base;
    });
  }

  document.querySelectorAll('[data-check]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      var row = btn.closest('[data-row]');
      if (row) row.classList.toggle('is-done', on);
      var title = btn.getAttribute('data-title') || '';
      btn.setAttribute('aria-label', title + (on ? ' 완료 취소' : ' 했어요'));
      updateCounts();
    });
  });

  // 2) 한 개만 고르는 칩: [data-choice-group] 안의 버튼
  document.querySelectorAll('[data-choice-group]').forEach(function (group) {
    group.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        group.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', 'true');

        // 목록 필터가 연결된 경우 (착한가격가게 업종)
        var target = group.getAttribute('data-filter-target');
        if (target) {
          var value = btn.getAttribute('data-value');
          document.querySelectorAll(target + ' [data-cat]').forEach(function (item) {
            item.hidden = !(value === 'all' || item.getAttribute('data-cat') === value);
          });
        }
      });
    });
  });

  // 3) 탭: [data-tabs] 안의 [data-tab] 버튼이 같은 이름의 [data-panel]을 보여준다
  document.querySelectorAll('[data-tabs]').forEach(function (tabs) {
    var buttons = tabs.querySelectorAll('[data-tab]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-tab');
        buttons.forEach(function (b) { b.setAttribute('aria-selected', String(b === btn)); });
        document.querySelectorAll('[data-panel]').forEach(function (p) {
          p.hidden = p.getAttribute('data-panel') !== name;
        });
      });
    });
  });

  // 4) 한 번 누르면 상태가 바뀌는 버튼 (홈트 했어요, 가봤어요)
  document.querySelectorAll('[data-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      btn.classList.toggle('is-on', on);
      btn.textContent = on ? btn.getAttribute('data-on') : btn.getAttribute('data-off');
    });
  });

  updateCounts();
})();
