/* ==========================================================================
   xã Vô Tranh — cổng tiện ích hành chính công · app.js
   Thuần ES2017, không module, không CDN, chạy được bằng file://.
   Không có network call nào: tìm kiếm, mở rộng, điều hướng, trợ lý ảo đều
   xử lý cục bộ trên DOM.
   --------------------------------------------------------------------------
   Ngữ nghĩa lọc giữ nguyên như bản gốc tham chiếu:
       if (keyword) show = matches;
       else if (!expanded && idx >= 10) show = false;
       else show = true;
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 1. Bỏ dấu tiếng Việt -------------------------------------- */

  // NFD tách dấu khỏi nguyên âm, xoá khối combining, rồi đ→d, cuối cùng lowercase.
  // "Lễ hội" -> "le hoi", "Đánh giá" -> "danh gia".
  function removeTones(value) {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  /* ---------- 2. Tham chiếu DOM ---------------------------------------- */

  var input = document.getElementById('q');
  var clearBtn = document.getElementById('clear');
  var countEl = document.getElementById('count');
  var liveEl = document.getElementById('live');
  var emptyEl = document.getElementById('empty');
  var emptyQEl = document.getElementById('empty-q');
  var emptyReset = document.getElementById('empty-reset');
  var backtop = document.getElementById('backtop');
  var assistant = document.getElementById('assistant');
  var assistantOpen = document.getElementById('assistant-open');
  var assistantClose = document.getElementById('assistant-close');
  var qnLinks = Array.prototype.slice.call(document.querySelectorAll('[data-qn]'));

  var zones = Array.prototype.slice.call(document.querySelectorAll('[data-zone]'));

  // Chuẩn bị mỗi thẻ: ngữ liệu tìm kiếm + nhãn + số mục.
  zones.forEach(function (zone) {
    var cards = Array.prototype.slice.call(zone.querySelectorAll('.card'));
    cards.forEach(function (card) {
      var label = card.querySelector('.label');
      card.dataset.search = removeTones(label ? label.textContent : card.textContent);
    });
    zone.dataset.total = String(cards.length);
    zone.dataset.expanded = zone.dataset.expanded || '0';

    // Nhãn nút mở rộng luôn suy ra từ số card thật của nhóm — không hardcode,
    // để xoá/thêm một card là nhãn tự đúng.
    var moreText = zone.querySelector('.btn-more-text');
    if (moreText && zone.dataset.expanded !== '1') {
      moreText.textContent = 'Xem tất cả ' + cards.length + ' mục';
    }
  });

  var prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 3. Tìm kiếm + mở rộng ------------------------------------ */

  var lastQuery = '';

  function applyFilter() {
    var keyword = removeTones((input.value || '').trim());
    var visibleTotal = 0;
    lastQuery = keyword;

    zones.forEach(function (zone) {
      var cards = Array.prototype.slice.call(zone.querySelectorAll('.card'));
      var expanded = zone.dataset.expanded === '1';
      var shown = 0;

      cards.forEach(function (card, idx) {
        var show;
        if (keyword) {
          show = card.dataset.search.indexOf(keyword) !== -1;
        } else if (!expanded && idx >= 10) {
          show = false;
        } else {
          show = true;
        }
        card.hidden = !show;
        if (show) shown += 1;
      });

      // Khi tìm kiếm: ẩn cả nhóm không có kết quả, ẩn nút "Xem tất cả".
      zone.hidden = keyword !== '' && shown === 0;
      visibleTotal += shown;

      var moreWrap = zone.querySelector('.zone-more');
      if (moreWrap) moreWrap.hidden = keyword !== '' || cards.length <= 10;
    });

    // Thanh đếm kết quả: không có từ khoá thì báo tổng số mục của trang,
    // có từ khoá thì báo số kết quả đang hiện (số này thay đổi theo từ khoá).
    if (countEl) {
      if (keyword) {
        countEl.innerHTML = 'Tìm thấy <strong>' + visibleTotal + '</strong> kết quả';
      } else {
        var totalAll = zones.reduce(function (sum, zone) {
          return sum + Number(zone.dataset.total || 0);
        }, 0);
        countEl.innerHTML = '<strong>' + totalAll + '</strong> tiện ích trong ' + zones.length + ' nhóm';
      }
    }

    // Trạng thái rỗng
    var isEmpty = keyword !== '' && visibleTotal === 0;
    if (emptyEl) emptyEl.classList.toggle('is-on', isEmpty);
    if (emptyQEl && isEmpty) emptyQEl.textContent = input.value.trim();

    // Thông báo cho trình đọc màn hình (chỉ khi có từ khoá, tránh spam lúc gõ)
    if (liveEl) {
      if (keyword) {
        liveEl.textContent = visibleTotal === 0
          ? 'Không tìm thấy kết quả cho ' + input.value.trim()
          : 'Tìm thấy ' + visibleTotal + ' kết quả';
      } else if (liveEl.textContent) {
        liveEl.textContent = '';
      }
    }

    if (clearBtn) clearBtn.classList.toggle('is-on', (input.value || '').length > 0);
  }

  if (input) {
    input.addEventListener('input', applyFilter);
    input.addEventListener('search', applyFilter);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && input.value) {
        input.value = '';
        applyFilter();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      input.value = '';
      applyFilter();
      input.focus();
    });
  }

  // Chip gợi ý trong trạng thái rỗng
  Array.prototype.forEach.call(document.querySelectorAll('[data-fill]'), function (chip) {
    chip.addEventListener('click', function () {
      input.value = chip.getAttribute('data-fill');
      applyFilter();
      input.focus();
    });
  });

  if (emptyReset) {
    emptyReset.addEventListener('click', function () {
      input.value = '';
      applyFilter();
      input.focus();
    });
  }

  // Nút "Xem tất cả N mục" / "Thu gọn"
  Array.prototype.forEach.call(document.querySelectorAll('.btn-more'), function (btn) {
    btn.addEventListener('click', function () {
      var zone = btn.closest('[data-zone]');
      var total = zone.dataset.total;
      var expanded = zone.dataset.expanded === '1';

      zone.dataset.expanded = expanded ? '0' : '1';
      btn.setAttribute('aria-expanded', String(!expanded));
      var textEl = btn.querySelector('.btn-more-text');
      if (textEl) {
        textEl.textContent = expanded ? 'Xem tất cả ' + total + ' mục' : 'Thu gọn';
      }
      applyFilter();

      // Khi thu gọn, đưa tiêu đề nhóm trở lại tầm nhìn để không mất ngữ cảnh.
      if (expanded) {
        var head = zone.querySelector('.zone-head');
        if (head) head.scrollIntoView({ block: 'start', behavior: prefersReduced ? 'auto' : 'smooth' });
        btn.focus({ preventScroll: true });
      }
    });
  });

  /* ---------- 4. Điều hướng nhanh 5 nhóm ------------------------------- */

  qnLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      qnLinks.forEach(function (other) {
        if (other !== link) other.removeAttribute('aria-current');
      });
      link.setAttribute('aria-current', 'true');
    });
  });

  // Tô sáng nhãn theo nhóm đang xem
  if ('IntersectionObserver' in window && qnLinks.length) {
    var byId = {};
    qnLinks.forEach(function (link) {
      byId[link.getAttribute('href').replace('#', '')] = link;
    });
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var active = byId[entry.target.id];
          if (!active) return;
          qnLinks.forEach(function (other) {
            if (other !== active) other.removeAttribute('aria-current');
          });
          active.setAttribute('aria-current', 'true');
        });
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
    );
    zones.forEach(function (zone) {
      if (zone.id) observer.observe(zone);
    });
  }

  /* ---------- 5. Về đầu trang ------------------------------------------ */

  function onScroll() {
    if (!backtop) return;
    backtop.classList.toggle('is-on', window.scrollY > 480);
  }

  if (backtop) {
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    backtop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
      var skip = document.getElementById('main');
      if (skip) skip.setAttribute('tabindex', '-1');
      if (skip) skip.focus({ preventScroll: true });
    });
  }

  /* ---------- 6. Thẻ chưa có trang ------------------------------------ */

  document.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('.card[aria-disabled="true"]') : null;
    if (!link) return;
    event.preventDefault();
    if (liveEl) liveEl.textContent = 'Mục “' + (link.querySelector('.label') || link).textContent.trim() + '” chưa có trang trong bản demo.';
  });

  /* ---------- 7. Trợ lý ảo (tĩnh, không gọi mạng) ---------------------- */

  function setAssistant(open) {
    if (!assistant || !assistantOpen) return;
    assistant.hidden = !open;
    assistantOpen.setAttribute('aria-expanded', String(open));
    if (open) {
      if (assistantClose) assistantClose.focus();
    } else {
      assistantOpen.focus();
    }
  }

  // Mọi nút mở trợ lý ảo: nút nổi và thẻ "Trợ lý ảo Vô Tranh" ở nhóm 2.
  var assistantTriggers = Array.prototype.slice.call(
    document.querySelectorAll('#assistant-open, [data-assistant-open]')
  );

  assistantTriggers.forEach(function (trigger) {
    trigger.addEventListener('click', function (event) {
      event.preventDefault();
      var isToggle = trigger === assistantOpen;
      setAssistant(isToggle ? assistant.hidden : true);
    });
  });

  if (assistantClose) {
    assistantClose.addEventListener('click', function () {
      setAssistant(false);
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && assistant && !assistant.hidden) {
      setAssistant(false);
    }
  });

  document.addEventListener('click', function (event) {
    if (!assistant || assistant.hidden) return;
    // Bỏ qua mọi nút mở panel (nút nổi và thẻ "Trợ lý ảo Vô Tranh"), nếu không
    // chính cú click mở panel sẽ bị coi là click ra ngoài và đóng ngay lập tức.
    if (assistant.contains(event.target)) return;
    if (event.target.closest && event.target.closest('#assistant-open, [data-assistant-open]')) return;
    setAssistant(false);
  });

  /* ---------- 8. Khởi động -------------------------------------------- */

  applyFilter();
})();
