// 잔소리 예보 화면 동작
// 내 정보·오늘 카드·했어요 기록은 서버(/api/me, /api/today)에서 읽고 쓴다. 공과금은 아직 브라우저 저장소.
// data-* 속성만 보고 동작하므로, 화면 HTML에 속성을 붙이면 같은 동작을 재사용할 수 있다.
(function () {
  'use strict';

  var PROFILE_KEY = 'jansori-onboarding';
  var BILLS_KEY = 'jansori-bills';
  var BILL_NOTIFIED_KEY = 'jansori-bills-notified';
  var CHECKS_KEY = 'jansori-task-checks';
  var SEOUL_DISTRICTS = ['강남구', '강동구', '강북구', '강서구', '관악구', '광진구', '구로구', '금천구', '노원구', '도봉구', '동대문구', '동작구', '마포구', '서대문구', '서초구', '성동구', '성북구', '송파구', '양천구', '영등포구', '용산구', '은평구', '종로구', '중구', '중랑구'];

  var serviceWorkerReady = null;
  if ('serviceWorker' in navigator) {
    serviceWorkerReady = navigator.serviceWorker.register('/prototype/sw.js')
      .then(function () { return navigator.serviceWorker.ready; })
      .catch(function () { return null; });
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function isInstalledApp() {
    return navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  }

  function needsIOSHomeScreenInstall() {
    return isIOS() && !isInstalledApp();
  }

  function showNotification(title, options) {
    if (serviceWorkerReady) {
      return serviceWorkerReady.then(function (registration) {
        if (registration && registration.showNotification) return registration.showNotification(title, options);
        if ('Notification' in window) return new Notification(title, options);
        throw new Error('이 브라우저는 알림을 지원하지 않아요.');
      });
    }
    if ('Notification' in window) return Promise.resolve().then(function () { return new Notification(title, options); });
    return Promise.reject(new Error('이 브라우저는 알림을 지원하지 않아요.'));
  }

  function readProfile() {
    try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); }
    catch (_) { return null; }
  }

  function readBills() {
    try {
      var bills = JSON.parse(localStorage.getItem(BILLS_KEY) || '[]');
      return Array.isArray(bills) ? bills : [];
    } catch (_) { return []; }
  }

  function updateBillCounts(count) {
    document.querySelectorAll('[data-bill-count]').forEach(function (el) {
      el.textContent = count + '개' + (el.closest('a') ? ' ›' : '');
    });
  }

  function localDateString(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  function billDueToday(bill, now) {
    if (bill.recurrence === 'once') return bill.dueDate === localDateString(now);
    var lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return now.getDate() === Math.min(Number(bill.dayOfMonth), lastDay);
  }

  function checkBillReminders() {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var now = new Date();
    var dateKey = localDateString(now);
    var sent = {};
    try { sent = JSON.parse(localStorage.getItem(BILL_NOTIFIED_KEY) || '{}'); } catch (_) { sent = {}; }
    readBills().forEach(function (bill) {
      var dueKey = bill.recurrence === 'monthly' ? dateKey.slice(0, 7) : dateKey;
      if (!billDueToday(bill, now) || sent[bill.id] === dueKey) return;
      showNotification('오늘은 ' + bill.label + ' 납부일이에요', {
        body: bill.recurrence === 'monthly' ? '매월 ' + bill.dayOfMonth + '일로 등록한 일정이에요.' : '오늘 납부일로 등록한 일정이에요.'
      }).then(function () {
        sent[bill.id] = dueKey;
        localStorage.setItem(BILL_NOTIFIED_KEY, JSON.stringify(sent));
      }).catch(function () {});
    });
  }

  function initBills() {
    var form = document.getElementById('bill-form');
    updateBillCounts(readBills().length);
    if (!form) return;

    var list = document.getElementById('bill-list');
    var empty = document.getElementById('bill-empty');
    var frequencyGroup = form.querySelector('[data-choice-group]');
    var dayWrap = document.getElementById('bill-day-wrap');
    var dateWrap = document.getElementById('bill-date-wrap');
    var daySelect = form.elements.dayOfMonth;
    var dateInput = form.elements.dueDate;
    var kindSelect = form.elements.kind;
    var customWrap = document.getElementById('bill-custom-wrap');
    var customInput = form.elements.customLabel;
    var permissionButton = document.getElementById('bill-notification-button');
    var permissionStatus = document.getElementById('bill-notification-status');
    var testNotificationButton = document.getElementById('bill-test-notification');

    for (var day = 1; day <= 31; day += 1) {
      var option = document.createElement('option');
      option.value = String(day);
      option.textContent = day + '일';
      daySelect.appendChild(option);
    }
    dateInput.min = localDateString(new Date());

    function selectedFrequency() {
      var selected = frequencyGroup.querySelector('[aria-pressed="true"]');
      return selected ? selected.getAttribute('data-value') : 'monthly';
    }
    function syncFrequency() {
      var monthly = selectedFrequency() === 'monthly';
      dayWrap.hidden = !monthly;
      dateWrap.hidden = monthly;
      daySelect.required = monthly;
      dateInput.required = !monthly;
    }
    frequencyGroup.querySelectorAll('button').forEach(function (button) {
      button.addEventListener('click', syncFrequency);
    });
    kindSelect.addEventListener('change', function () {
      var custom = kindSelect.value === '직접 입력';
      customWrap.hidden = !custom;
      customInput.required = custom;
    });

    function updatePermissionStatus() {
      if (needsIOSHomeScreenInstall()) {
        permissionStatus.textContent = '아이폰 Safari에서는 공유 버튼 → 홈 화면에 추가 후, 설치된 아이콘으로 열어 알림을 켜 주세요.';
        permissionButton.disabled = false;
        permissionButton.textContent = '홈 화면에 추가 안내';
        permissionButton.classList.remove('is-on');
      } else if (!('Notification' in window)) {
        permissionStatus.textContent = '이 브라우저는 알림을 지원하지 않아요.';
        permissionButton.disabled = true;
        permissionButton.textContent = '지원 안 함';
      } else if (Notification.permission === 'granted') {
        permissionStatus.textContent = '알림 권한이 켜져 있어요. 납부일 확인은 사이트를 열었을 때 진행돼요.';
        permissionButton.textContent = '알림 켜짐';
        permissionButton.classList.add('is-on');
      } else if (Notification.permission === 'denied') {
        permissionStatus.textContent = '이 사이트 알림이 차단돼 있어요. 브라우저 설정에서 직접 허용해야 해요.';
        permissionButton.textContent = '허용 방법 보기';
        permissionButton.classList.remove('is-on');
      } else {
        permissionStatus.textContent = '날짜 알림을 받으려면 브라우저 알림 권한이 필요해요.';
        permissionButton.textContent = '알림 켜기';
        permissionButton.classList.remove('is-on');
      }
    }
    permissionButton.addEventListener('click', function () {
      if (needsIOSHomeScreenInstall()) {
        permissionStatus.textContent = 'Safari 하단 공유 버튼 → 홈 화면에 추가 → 새로 생긴 잔소리 예보 아이콘으로 실행한 뒤 알림을 켜 주세요.';
        return;
      }
      if (!('Notification' in window)) return;
      if (Notification.permission === 'denied') {
        permissionStatus.textContent = '주소창 왼쪽 아이콘 → 이 사이트에 대한 권한 → 알림 → 허용을 선택하세요. 차단을 풀면 이 페이지에서 알림 켜기를 다시 누를 필요 없이 바로 적용돼요.';
        return;
      }
      Notification.requestPermission().then(function () {
        updatePermissionStatus();
        checkBillReminders();
      });
    });
    testNotificationButton.addEventListener('click', function () {
      if (needsIOSHomeScreenInstall()) {
        permissionStatus.textContent = '먼저 Safari 공유 버튼 → 홈 화면에 추가를 선택하고, 설치된 앱을 열어 테스트해 주세요.';
        return;
      }
      if (!('Notification' in window)) {
        permissionStatus.textContent = '이 브라우저는 알림을 지원하지 않아요.';
        return;
      }
      function showTestNotification() {
        var bill = readBills()[0];
        var label = bill ? bill.label : '공과금';
        var recurrenceCopy = bill && bill.recurrence === 'monthly' ? '매월 ' + bill.dayOfMonth + '일로 등록한 일정이에요.' : bill && bill.dueDate ? bill.dueDate + ' 납부일로 등록한 일정이에요.' : '등록한 납부일 알림 예시예요.';
        showNotification('오늘은 ' + label + ' 납부일이에요', { body: recurrenceCopy, data: { url: '/prototype/bills.html' } })
          .then(function () {
          permissionStatus.textContent = '브라우저에 테스트 알림 표시를 요청했어요. 표시 여부를 확인하고 있어요.';
          }).catch(function (error) {
            permissionStatus.textContent = '알림 생성 실패: ' + (error && error.message ? error.message : '브라우저 알림 설정을 확인해 주세요.');
          });
      }
      if (Notification.permission === 'granted') showTestNotification();
      else if (Notification.permission === 'denied') permissionStatus.textContent = '주소창 왼쪽 사이트 설정에서 알림을 허용해 주세요.';
      else Notification.requestPermission().then(function (permission) {
        updatePermissionStatus();
        if (permission === 'granted') showTestNotification();
        else permissionStatus.textContent = '알림이 허용되지 않았어요. 브라우저의 사이트 알림 설정에서 허용해 주세요.';
      });
    });

    function renderBills() {
      var bills = readBills();
      list.replaceChildren();
      empty.hidden = bills.length > 0;
      updateBillCounts(bills.length);
      bills.forEach(function (bill) {
        var card = document.createElement('article');
        card.className = 'card';
        card.style.cssText = 'display:flex;align-items:center;gap:12px;padding:14px;border-radius:18px';
        var copy = document.createElement('div');
        copy.style.cssText = 'flex:1;min-width:0';
        var title = document.createElement('p');
        title.style.cssText = 'font-size:15px;font-weight:700';
        title.textContent = bill.label;
        var detail = document.createElement('p');
        detail.className = 'small';
        detail.style.marginTop = '4px';
        detail.textContent = bill.recurrence === 'monthly' ? '매월 ' + bill.dayOfMonth + '일' : bill.dueDate;
        var remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'choice round';
        remove.textContent = '삭제';
        remove.setAttribute('aria-label', bill.label + ' 일정 삭제');
        remove.addEventListener('click', function () {
          localStorage.setItem(BILLS_KEY, JSON.stringify(readBills().filter(function (item) { return item.id !== bill.id; })));
          renderBills();
        });
        copy.append(title, detail);
        card.append(copy, remove);
        list.appendChild(card);
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var frequency = selectedFrequency();
      var kind = kindSelect.value;
      var label = kind === '직접 입력' ? customInput.value.trim() : kind;
      if (!label) { customInput.focus(); return; }
      var bill = {
        id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
        label: label,
        recurrence: frequency,
        dayOfMonth: frequency === 'monthly' ? Number(daySelect.value) : null,
        dueDate: frequency === 'once' ? dateInput.value : null
      };
      var bills = readBills();
      bills.push(bill);
      localStorage.setItem(BILLS_KEY, JSON.stringify(bills));
      form.reset();
      frequencyGroup.querySelectorAll('button').forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.getAttribute('data-value') === 'monthly'));
      });
      customWrap.hidden = true;
      customInput.required = false;
      syncFrequency();
      renderBills();
      updatePermissionStatus();
      checkBillReminders();
    });

    syncFrequency();
    updatePermissionStatus();
    renderBills();
  }

  function initProfileSummary() {
    var profile = readProfile();
    var name = document.querySelector('[data-profile-name]');
    var summary = document.querySelector('[data-profile-summary]');
    var greeting = document.querySelector('[data-home-greeting]');
    var healthBadge = document.querySelector('[data-info-health-badge]');
    if (name) name.textContent = profile && profile.name ? profile.name + '님' : '내 정보';
    if (summary) summary.textContent = profile ? (profile.occupation === 'student' ? '학생' : profile.occupation === 'job_seeker' ? '취준생' : profile.occupation === 'employee' ? '직장인' : '기타') + ' · ' + profile.district : '온보딩에서 정보를 입력해 주세요';
    if (greeting) greeting.textContent = profile ? (profile.name ? profile.name + '님, 오늘의 예보' : profile.district + ', 오늘의 예보') : '오늘의 예보';

    var healthCopy = document.querySelector('[data-home-health-copy]');
    if (healthCopy) {
      if (!profile || !profile.birthYear) healthCopy.textContent = '온보딩에서 출생연도를 입력해 주세요';
      else {
        var current = new Date().getFullYear();
        var eligible = current - Number(profile.birthYear) >= 20 && Number(profile.birthYear) % 2 === current % 2;
        healthCopy.textContent = eligible ? current + '년 ' + (Number(profile.birthYear) % 2 === 0 ? '짝수' : '홀수') + '년생 대상 · 12월 31일 마감' : '다음 검진 대상 연도를 확인해 보세요';
      }
    }
    if (healthBadge) {
      if (!profile || !profile.birthYear) healthBadge.textContent = '출생연도 설정 필요';
      else {
        var currentYear = new Date().getFullYear();
        var birthYear = Number(profile.birthYear);
        var checkupYear = currentYear - birthYear >= 20 && birthYear % 2 === currentYear % 2;
        healthBadge.textContent = checkupYear ? '올해 대상' : '다음 검진 ' + (currentYear + (birthYear % 2 === currentYear % 2 ? 2 : 1)) + '년';
      }
    }
  }

  function initOnboarding() {
    var form = document.getElementById('onboarding-form');
    if (!form) return;
    var profile = readProfile() || {};
    var region = document.getElementById('ob-region');
    var year = document.getElementById('ob-year');
    if (region) region.value = profile.district || '';
    if (year) year.value = profile.birthYear || '';
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var district = region.value.trim().replace(/\s+/g, '');
      if (SEOUL_DISTRICTS.indexOf(district) < 0) {
        region.setCustomValidity('서울시 구 이름을 입력해 주세요. 예: 영등포구');
        region.reportValidity();
        region.addEventListener('input', function clearDistrictError() { region.setCustomValidity(''); region.removeEventListener('input', clearDistrictError); });
        return;
      }
      var birthYear = Number(year.value);
      if (!Number.isInteger(birthYear) || birthYear < 1900 || birthYear > new Date().getFullYear()) {
        year.setCustomValidity('태어난 해를 확인해 주세요.');
        year.reportValidity();
        year.addEventListener('input', function clearYearError() { year.setCustomValidity(''); year.removeEventListener('input', clearYearError); });
        return;
      }
      var selected = function (label) {
        var group = form.querySelector('[aria-label="' + label + '"]');
        var button = group && group.querySelector('button[aria-pressed="true"]');
        return button ? button.getAttribute('data-value') : null;
      };
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ district: district, birthYear: birthYear, gender: selected('성별'), occupation: selected('직업') || 'student' }));
      window.location.href = 'home.html';
    });
  }

  function initHealthProfile() {
    var birth = document.querySelector('[data-health-birth]');
    if (!birth) return;
    var profile = readProfile();
    var headline = document.querySelector('[data-health-headline]');
    var deadline = document.querySelector('[data-health-deadline]');
    var deadlineCard = document.querySelector('[data-health-deadline-card]');
    var badge = document.querySelector('[aria-labelledby="hc"] > div > div:nth-child(2)');
    var copy = document.querySelector('[data-health-copy]');
    if (!profile || !profile.birthYear) {
      birth.textContent = '온보딩에서 태어난 해를 입력해 주세요';
      if (headline) headline.textContent = '출생연도를 입력하면 검진 정보를 알려드려요';
      if (deadline) deadline.textContent = '정보가 아직 없어요';
      if (deadlineCard) deadlineCard.hidden = true;
      if (badge) badge.hidden = true;
      return;
    }
    var year = Number(profile.birthYear);
    var thisYear = new Date().getFullYear();
    var eligible = thisYear - year >= 20 && year % 2 === thisYear % 2;
    birth.textContent = (year % 2 === 0 ? '짝수' : '홀수') + '년생 (' + year + '년생)';
    if (headline) headline.textContent = eligible ? '올해 검진 대상이에요' : '올해는 검진 대상이 아니에요';
    if (deadline) deadline.textContent = eligible ? '12월 31일까지' : (thisYear + (year % 2 === thisYear % 2 ? 2 : 1)) + '년 대상';
    if (deadlineCard) deadlineCard.hidden = false;
    if (badge) badge.hidden = !eligible;
    if (copy) copy.textContent = eligible ? '일반검진은 본인 부담이 없어요. 연말엔 예약이 몰리니 미리 확인해 주세요. 정확한 대상 여부는 공단에서 확인해요.' : '건강검진은 2년에 한 번 받을 수 있어요. 정확한 대상 여부는 공단에서 확인해요.';
    if (eligible && badge) badge.querySelector('p:last-child').textContent = 'D-' + Math.max(0, Math.ceil((new Date(thisYear, 11, 31) - new Date()) / 86400000));
  }

  function initFoodStores() {
    var list = document.querySelector('[data-store-list]');
    var heading = document.querySelector('[data-food-heading]');
    var count = document.querySelector('[data-food-count]');
    var badge = document.querySelector('[data-info-food-badge]');
    var homeCopy = document.querySelector('[data-home-food-copy]');
    if (!list && !badge && !homeCopy) return;
    var profile = readProfile();
    if (!profile || !profile.district) {
      if (list) list.textContent = '온보딩에서 사는 구를 설정해 주세요.';
      if (badge) badge.textContent = '구 설정 필요';
      if (homeCopy) homeCopy.textContent = '온보딩에서 사는 구를 설정해 주세요';
      return;
    }
    if (heading) heading.textContent = profile.district + ' 착한가격 외식업소';
    if (list) list.textContent = '외식업소를 불러오는 중...';
    fetch('/api/prototype/good-stores?district=' + encodeURIComponent(profile.district))
      .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.error || '가게 정보를 불러오지 못했어요.'); return data; }); })
      .then(function (stores) {
        if (list) list.replaceChildren();
        if (count) count.textContent = stores.length + '곳';
        if (badge) badge.textContent = stores.length + '곳';
        if (homeCopy) homeCopy.textContent = stores.length ? profile.district + ' 외식업소 ' + stores.length + '곳' : profile.district + ' 등록 외식업소가 없어요';
        if (!stores.length) { if (list) list.textContent = profile.district + '에 등록된 외식업소가 없어요.'; return; }
        if (!list) return;
        stores.forEach(function (store) {
          var card = document.createElement('article');
          card.className = 'card';
          card.style.cssText = 'padding:14px;border-radius:18px';
          var name = document.createElement('p'); name.style.fontWeight = '700'; name.textContent = store.name;
          var address = document.createElement('p'); address.className = 'small'; address.style.marginTop = '4px'; address.textContent = store.address || '주소 정보 없음';
          var menu = store.menus && store.menus[0];
          card.append(name, address);
          if (menu) { var detail = document.createElement('p'); detail.className = 'small'; detail.style.marginTop = '7px'; detail.textContent = menu.name + (menu.price == null ? '' : ' · ' + Number(menu.price).toLocaleString() + '원'); card.appendChild(detail); }
          list.appendChild(card);
        });
      })
      .catch(function (error) {
        if (list) list.textContent = error.message || '가게 정보를 불러오지 못했어요.';
        if (badge) badge.textContent = '정보 불러오기 실패';
        if (homeCopy) homeCopy.textContent = '외식업소 정보를 불러오지 못했어요';
      });
  }

  function initWeather() {
    var box = document.getElementById('hourly');
    var homeRegion = document.querySelector('[data-home-weather-region]');
    var homeHeadline = document.querySelector('[data-home-weather-headline]');
    var homeTemp = document.querySelector('[data-home-weather-temp]');
    var infoBadge = document.querySelector('[data-info-weather-badge]');
    if (!box && !homeRegion && !infoBadge) return;
    var profile = readProfile();
    var regionLabel = document.querySelector('[data-weather-region]');
    var title = document.getElementById('fz');
    var pill = box ? document.querySelector('.pill.red') : null;
    if (!profile || !profile.district) {
      if (regionLabel) regionLabel.textContent = '온보딩에서 구를 설정해 주세요';
      if (title) title.textContent = '지역을 설정하면 날씨를 알려드려요';
      if (box) box.replaceChildren();
      if (homeRegion) homeRegion.textContent = '온보딩에서 구를 설정해 주세요';
      if (homeHeadline) homeHeadline.textContent = '지역 날씨 정보가 필요해요';
      if (infoBadge) infoBadge.textContent = '구 설정 필요';
      return;
    }
    if (regionLabel) regionLabel.textContent = profile.district + ' · 기상청 단기예보';
    if (homeRegion) homeRegion.textContent = profile.district + ' · 오늘 밤';
    if (title) title.textContent = '지역 날씨를 불러오는 중...';
    if (homeHeadline) homeHeadline.textContent = '기상청 예보를 불러오는 중...';
    fetch('/api/prototype/weather?district=' + encodeURIComponent(profile.district))
      .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.error || '예보를 불러오지 못했어요.'); return data; }); })
      .then(function (data) {
        if (box) box.replaceChildren();
        if (pill) pill.textContent = data.level === 'high' ? '동파 위험 높음' : data.level === 'warning' ? '동파 주의' : '오늘 날씨';
        if (title) title.textContent = data.level === 'high' ? '영하가 ' + data.subZeroHours + '시간 이어져요. 수도 계량기를 감싸 주세요.' : data.headline;
        if (homeHeadline) homeHeadline.textContent = data.headline;
        var currentTemp = data.hourly.find(function (hour) { return hour.tmp !== null; });
        if (homeTemp) homeTemp.textContent = currentTemp ? currentTemp.tmp + '°' : '';
        if (infoBadge) infoBadge.textContent = currentTemp ? '오늘 ' + currentTemp.tmp + '°' : '예보 확인';
        var maxAbs = Math.max(1, ...data.hourly.map(function (h) { return Math.abs(h.tmp || 0); }));
        if (!box) return;
        data.hourly.forEach(function (hour) {
          var col = document.createElement('div'); col.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px';
          var temp = document.createElement('span'); temp.style.cssText = 'font-size:12px;font-weight:700'; temp.textContent = hour.tmp == null ? '-' : hour.tmp + '°';
          var bar = document.createElement('div'); bar.style.cssText = 'width:100%;border-radius:8px;background:#8EA3CF;height:' + Math.round(Math.abs(hour.tmp || 0) / maxAbs * 48 + 6) + 'px';
          var at = document.createElement('span'); at.style.cssText = 'font-size:11px;color:#B9C7E6'; at.textContent = hour.time + '시';
          col.append(temp, bar, at); box.appendChild(col);
        });
      })
      .catch(function (error) {
        if (title) title.textContent = error.message || '예보를 불러오지 못했어요.';
        if (pill) pill.textContent = '예보 확인 필요';
        if (homeHeadline) homeHeadline.textContent = error.message || '예보를 불러오지 못했어요';
        if (infoBadge) infoBadge.textContent = '예보 설정 필요';
        if (box) box.replaceChildren();
      });
  }

  // ---- 서버의 내 정보 → 화면 (브라우저 저장소는 화면 그리기용 복사본) ----
  var PAGE = location.pathname.split('/').pop() || 'index.html';
  var PUBLIC_PAGES = ['index.html', 'onboarding.html'];

  function loadMe() {
    return fetch('/api/me', { cache: 'no-store', credentials: 'same-origin' }).then(function (res) {
      if (res.status === 401) return null;
      if (!res.ok) throw new Error('me ' + res.status);
      return res.json();
    });
  }

  function cacheProfile(me) {
    if (!me || !me.onboarded) { try { localStorage.removeItem(PROFILE_KEY); } catch (_) {} return; }
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({
        name: me.name, district: me.district, dong: me.dong,
        birthYear: me.birthYear, gender: me.gender, occupation: me.occupation,
      }));
    } catch (_) {}
  }

  function setStreak(me) {
    document.querySelectorAll('[data-streak]').forEach(function (el) {
      el.setAttribute('data-streak', String(me ? me.streak : 0));
      el.setAttribute('data-streak-live', '');
      el.textContent = me ? me.streak : 0;
    });
  }

  var TAG = { health: '의', food: '식', home: '주' };
  var DETAIL = {
    health_checkup: '/info/health', home_training: '/info/health',
    good_price_store: '/info/food', waste_sorting: '/info/food',
    cold_wave: '/info/home', freeze_pipe: '/info/home', heat_wave: '/info/home', bill_due: '/info/home',
  };
  var CHECK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  var ARROW_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8792B0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  function taskRow(card) {
    var done = card.response === 'done';
    var row = document.createElement('div');
    row.className = 'task' + (done ? ' is-done' : '');
    row.setAttribute('data-row', '');

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'check';
    btn.setAttribute('data-check', '');
    btn.setAttribute('data-card-id', card.id);
    btn.setAttribute('aria-pressed', String(done));
    btn.setAttribute('aria-label', card.title + (done ? ' 완료 취소' : ' 했어요'));
    btn.innerHTML = CHECK_SVG;

    var main = document.createElement('div');
    main.className = 'task-main';
    var head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;gap:6px';
    var tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = TAG[card.category] || '';
    var title = document.createElement('span'); title.className = 'task-title'; title.textContent = card.title;
    head.append(tag, title);
    main.appendChild(head);
    if (card.body) {
      var body = document.createElement('p'); body.className = 'small'; body.style.marginTop = '3px'; body.textContent = card.body;
      main.appendChild(body);
    }

    var link = document.createElement('a');
    link.className = 'icon-btn'; link.style.width = '32px';
    link.href = DETAIL[card.topicKey] || '/info';
    link.setAttribute('aria-label', card.title + ' 자세히');
    link.innerHTML = ARROW_SVG;

    row.append(btn, main, link);
    bindCardCheck(btn, row, card);
    return row;
  }

  // 오늘 카드 체크 (홈, 할 일 화면 공통) → /api/today/check 에 저장해서 두 화면이 같은 값을 본다
  function bindCardCheck(btn, row, card) {
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      function apply(v) {
        btn.setAttribute('aria-pressed', String(v));
        row.classList.toggle('is-done', v);
        btn.setAttribute('aria-label', card.title + (v ? ' 완료 취소' : ' 했어요'));
        updateCounts();
      }
      apply(on);
      btn.disabled = true;
      fetch('/api/today/check', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ cardId: card.id, done: on }),
      })
        .then(function (res) { if (!res.ok) throw new Error('check ' + res.status); return loadMe(); })
        .then(function (me) { if (me) setStreak(me); })
        .catch(function () { apply(!on); alert('저장하지 못했어요. 잠시 후 다시 눌러 주세요.'); })
        .then(function () { btn.disabled = false; });
    });
  }

  // 할 일 화면: 오늘 카드를 같은 분야(의·식·주) 칸에 넣는다. 같은 일을 하는 기본 항목이 있으면 그 자리를 대신한다.
  var TOPIC_TASK = {
    health_checkup: '건강검진 예약하기',
    home_training: '15분 스트레칭 홈트',
    good_price_store: '착한가격가게 한 곳 가보기',
    freeze_pipe: '수도 계량기 감싸기',
  };
  var CHECK_SVG_SM = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';

  function todoCardRow(card) {
    var done = card.response === 'done';
    var row = document.createElement('div');
    row.className = 'task-row' + (done ? ' is-done' : '');
    row.setAttribute('data-row', '');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'check sm';
    btn.setAttribute('data-check', '');
    btn.setAttribute('data-card-id', card.id);
    btn.setAttribute('aria-pressed', String(done));
    btn.setAttribute('aria-label', card.title + (done ? ' 완료 취소' : ' 했어요'));
    btn.innerHTML = CHECK_SVG_SM;
    var label = document.createElement('span'); label.className = 'label-text'; label.textContent = card.title;
    var when = document.createElement('span'); when.className = 'small'; when.style.fontSize = '12px'; when.textContent = '오늘';
    row.append(btn, label, when);
    bindCardCheck(btn, row, card);
    return row;
  }

  function initTodoCards() {
    var scope = document.querySelector('[data-check-scope="week"]');
    if (!scope) return;
    fetch('/api/today', { cache: 'no-store', credentials: 'same-origin' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (d) {
        if (!d || !d.ok) return;
        var sections = {};
        scope.querySelectorAll('section').forEach(function (sec) {
          var num = sec.querySelector('.num');
          if (num) sections[num.textContent.trim()] = sec;
        });
        d.cards.forEach(function (card) {
          var sec = sections[TAG[card.category]];
          if (!sec) return;
          var row = todoCardRow(card);
          var same = TOPIC_TASK[card.topicKey];
          var old = same && sec.querySelector('[data-check][data-title="' + same + '"]');
          if (old && old.closest('[data-row]')) {
            old.closest('[data-row]').replaceWith(row);
          } else {
            var head = sec.firstElementChild;
            head.insertAdjacentElement('afterend', row);
          }
        });
        updateCounts();
      })
      .catch(function () {});
  }

  // 뒤로 가기로 돌아오면 저장된 예전 화면 대신 새로 그린다 (두 화면 체크가 어긋나 보이지 않게)
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });

  function initToday() {
    var list = document.querySelector('[data-today-list]');
    if (!list) return;
    fetch('/api/today', { cache: 'no-store', credentials: 'same-origin' })
      .then(function (res) { return res.json().then(function (d) { if (!res.ok || !d.ok) throw new Error(d.error || '오늘 카드를 불러오지 못했어요.'); return d; }); })
      .then(function (d) {
        list.replaceChildren();
        document.querySelectorAll('[data-total-count]').forEach(function (el) { el.textContent = d.cards.length; });
        if (!d.cards.length) {
          var p = document.createElement('p'); p.className = 'small'; p.style.padding = '14px 2px';
          p.textContent = '오늘은 챙길 잔소리가 없어요. 푹 쉬어요!';
          list.appendChild(p);
        }
        d.cards.forEach(function (card) { list.appendChild(taskRow(card)); });
        updateCounts();
      })
      .catch(function (e) {
        list.replaceChildren();
        var p = document.createElement('p'); p.className = 'small'; p.style.padding = '14px 2px';
        p.textContent = e.message === 'onboarding_required' ? '온보딩을 마치면 오늘의 잔소리가 와요.' : '오늘 카드를 불러오지 못했어요. 새로고침해 주세요.';
        list.appendChild(p);
      });
  }

  function runPage(me) {
    if (me) { cacheProfile(me); setStreak(me); }
    initOnboarding();
    initProfileSummary();
    initHealthProfile();
    initFoodStores();
    initWeather();
    initToday();
    initTodoCards();
  }

  loadMe()
    .then(function (me) {
      if (!me) {
        cacheProfile(null);
        if (PUBLIC_PAGES.indexOf(PAGE) < 0) { location.replace('/prototype/index.html'); return; }
      } else if (!me.onboarded && PUBLIC_PAGES.indexOf(PAGE) < 0) {
        location.replace('/onboarding'); return;
      }
      runPage(me);
    })
    .catch(function () { runPage(null); }); // 서버에 못 닿으면 마지막으로 받은 정보로 그린다

  initBills();
  checkBillReminders();
  window.setInterval(checkBillReminders, 60 * 1000);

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
      if (el.hasAttribute('data-streak-live')) return; // 서버 값이면 이미 오늘 기록이 들어 있다
      var base = Number(el.getAttribute('data-streak'));
      var scope = document.querySelector('[data-check-scope="today"]');
      if (!scope) return;
      var all = scope.querySelectorAll('[data-check]').length;
      var done = scope.querySelectorAll('[data-check][aria-pressed="true"]').length;
      el.textContent = all && done === all ? base + 1 : base;
    });
  }

  // 할 일 화면(이번 주 할 일) 체크는 서버(/api/tasks)에 저장해 내 정보의 스탬프와 맞춘다.
  // 서버에 못 닿으면 예전처럼 이 브라우저에만 저장한다.
  var weekServer = false;

  function setPressed(btn, on) {
    var title = btn.getAttribute('data-title') || '';
    btn.setAttribute('aria-pressed', String(on));
    var row = btn.closest('[data-row]');
    if (row) row.classList.toggle('is-done', on);
    btn.setAttribute('aria-label', title + (on ? ' 완료 취소' : ' 했어요'));
  }

  function readLocalChecks() {
    try { return JSON.parse(localStorage.getItem(CHECKS_KEY) || '{}'); } catch (_) { return {}; }
  }

  function saveLocalCheck(title, on) {
    var saved = readLocalChecks();
    saved[title] = on;
    try { localStorage.setItem(CHECKS_KEY, JSON.stringify(saved)); } catch (_) {}
  }

  var staticChecks = Array.prototype.slice.call(document.querySelectorAll('[data-check][data-title]'));

  staticChecks.forEach(function (btn) {
    var title = btn.getAttribute('data-title') || '';
    var saved = readLocalChecks();
    setPressed(btn, saved[title] === true);
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      setPressed(btn, on);
      updateCounts();
      if (!weekServer) { saveLocalCheck(title, on); return; }
      btn.disabled = true;
      fetch('/api/tasks', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ taskKey: title, done: on }),
      })
        .then(function (res) { if (!res.ok) throw new Error('tasks ' + res.status); saveLocalCheck(title, on); })
        .catch(function () { setPressed(btn, !on); updateCounts(); alert('저장하지 못했어요. 잠시 후 다시 눌러 주세요.'); })
        .then(function () { btn.disabled = false; });
    });
  });

  if (staticChecks.length) {
    fetch('/api/tasks', { cache: 'no-store', credentials: 'same-origin' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (d) {
        if (!d || !d.ok) return;
        weekServer = true;
        var done = {};
        d.checks.forEach(function (t) { done[t] = true; });
        staticChecks.forEach(function (btn) { setPressed(btn, done[btn.getAttribute('data-title') || ''] === true); });
        updateCounts();
      })
      .catch(function () {});
  }
  updateCounts();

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
