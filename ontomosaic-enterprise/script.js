(() => {
  const nav = document.querySelector('.nav');
  const menu = document.querySelector('.menu-toggle');
  menu?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  });
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    menu?.setAttribute('aria-expanded', 'false');
  }));

  let language = 'en';
  const hooks = [];

  /* ---------------------------------------------------------- scrollspy */
  const navLinks = [...document.querySelectorAll('.nav a[data-nav]')];
  const sections = {
    story: document.querySelector('#story'),
    demo: document.querySelector('#demo'),
    technical: document.querySelector('#technical')
  };
  let frame = 0;
  function updateNav() {
    frame = 0;
    const probe = window.scrollY + 140;
    const demoTop = sections.demo ? sections.demo.getBoundingClientRect().top + window.scrollY : Infinity;
    const technicalTop = sections.technical ? sections.technical.getBoundingClientRect().top + window.scrollY : Infinity;
    const active = probe >= technicalTop ? 'technical' : probe >= demoTop ? 'demo' : 'story';
    navLinks.forEach(link => {
      if (link.dataset.nav === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function queueNav() {
    if (frame) return;
    frame = window.requestAnimationFrame(updateNav);
  }
  window.addEventListener('scroll', queueNav, { passive: true });
  window.addEventListener('resize', queueNav);
  updateNav();

  /* ----------------------------------------------------------- language */
  const translatable = [...document.querySelectorAll('[data-en]')];
  translatable.forEach(node => {
    if (node.dataset.zh == null) node.dataset.zh = node.textContent;
  });
  const languageButtons = [...document.querySelectorAll('[data-language]')];
  const pick = (en, zh) => (language === 'zh' ? zh : en);

  function setLanguage(next) {
    const key = next === 'en' ? 'en' : 'zh';
    language = key;
    document.documentElement.lang = key === 'en' ? 'en' : 'zh-CN';
    translatable.forEach(node => {
      const value = node.dataset[key];
      if (value != null) node.textContent = value;
    });
    languageButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === key)));
    try { localStorage.setItem('ontomosaic-enterprise-language-v4', key); } catch { /* private browsing */ }
    hooks.forEach(hook => hook());
  }

  languageButtons.forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.language)));

  /* ---------------------------------------------------------- evolution */
  const evolution = document.querySelector('[data-evolution]');
  if (evolution) {
    const tabs = [...evolution.querySelectorAll('[data-era-tab]')];
    const panels = [...evolution.querySelectorAll('[data-era-panel]')];
    const live = evolution.querySelector('[data-era-live]');
    const source = evolution.querySelector('[data-era-source]');
    const sources = {
      apps: ['Application', '应用'],
      workflow: ['Workflow', 'Workflow'],
      agent: ['Ontology', '本体']
    };
    function setEra(era) {
      evolution.dataset.era = era;
      tabs.forEach(tab => {
        const on = tab.dataset.eraTab === era;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
      });
      panels.forEach(panel => { panel.hidden = panel.dataset.eraPanel !== era; });
      const active = panels.find(panel => panel.dataset.eraPanel === era);
      if (live && active) live.textContent = active.querySelector('h3')?.textContent || '';
      if (source) source.textContent = pick(...sources[era]);
    }
    tabs.forEach(tab => {
      tab.addEventListener('click', () => setEra(tab.dataset.eraTab));
      tab.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const index = tabs.indexOf(tab);
        const next = event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? tabs.length - 1
            : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        tabs[next].focus();
        setEra(tabs[next].dataset.eraTab);
      });
    });
    setEra('apps');
    hooks.push(() => setEra(evolution.dataset.era || 'apps'));
  }

  /* ------------------------------------------------------------ mapping */
  const mapping = document.querySelector('[data-mapping]');
  if (mapping) {
    const rows = [...mapping.querySelectorAll('.mapping-row[data-trace]')];
    const note = mapping.querySelector('[data-map-copy]');
    const clearButton = mapping.querySelector('[data-map-clear]');
    const notes = {
      intent: {
        en: 'The activity label is only a candidate. It becomes an action when its intent class agrees with an effect class observed in data.',
        zh: 'Activity 的名字只是候选。只有当它的意图类与数据中观察到的效果类一致时，它才成为一个 Action。'
      },
      guard: {
        en: 'Rules state only part of the guard. The payment dependency comes from another action, and a source system can still reject the write.',
        zh: '规则只说明了一部分 Guard。payment 依赖来自另一个 Action，而数据源本身也可能拒绝写入。'
      },
      effect: {
        en: 'One action writes across systems. Its footprint is the set of properties it reads and writes, not a single table update.',
        zh: '一个 Action 会跨系统写入。它的 footprint 是读写属性的集合，而不是一次单表 update。'
      },
      ground: {
        en: 'Every entity type maps to a table grain; every property maps to a source column. The mapping is versioned together with the ontology.',
        zh: '每个实体类型对应一张表的粒度；每个属性对应一个源字段。映射与本体一起版本化。'
      }
    };
    const fallback = {
      en: 'Select a row to trace the mapping from workflow intent to ontology element and source data.',
      zh: '选择一行，追踪 Workflow 意图、Ontology 元素与源数据之间的映射。'
    };
    function updateNote() {
      const key = mapping.dataset.trace;
      if (note) note.textContent = key ? notes[key]?.[language] || fallback.en : fallback[language];
      if (clearButton) clearButton.hidden = !key;
    }
    function setTrace(key) {
      if (key) mapping.dataset.trace = key;
      else delete mapping.dataset.trace;
      rows.forEach(row => {
        row.classList.toggle('is-active', Boolean(key) && row.dataset.trace === key);
        row.setAttribute('aria-pressed', String(Boolean(key) && row.dataset.trace === key));
      });
      updateNote();
    }
    rows.forEach(row => row.addEventListener('click', () => {
      setTrace(mapping.dataset.trace === row.dataset.trace ? null : row.dataset.trace);
    }));
    clearButton?.addEventListener('click', () => setTrace(null));
    hooks.push(updateNote);
    updateNote();
  }

  /* ---------------------------------------------------- induction lab */
  const lab = document.querySelector('[data-lab]');
  if (lab) {
    const states = [
      {
        title: 'Fulfill order',
        subtitle: '“Stock and captured payment allow the order to leave the warehouse.”',
        task: ['When an order is confirmed, the operator checks stock and payment.', 'Quantity must be available and payment captured before the order leaves.', 'Fulfilling reserves stock, ships the order, posts revenue, and starts the SLA clock.'],
        concepts: ['order', 'stock', 'payment'],
        actions: ['check', 'reserve', 'ship', 'post'],
        graph: ['ORDER', 'INVENTORY', 'PAYMENT', 'FULFILL', 'ERP'],
        graphState: 'DRAFT / 01',
        sourceKicker: 'WORKFLOW TASK DESCRIPTION',
        step: '01 / SCAN WORKFLOW',
        copy: 'Read the activity and its rule. Extract the objects, the intent, and the writes it implies.',
        detail: ['Fulfill order', 'order.status = confirmed AND stock.available >= qty AND payment.status = captured', 'order.status := fulfilled; stock.reserved += qty; +Shipment', 'FulfillOrder → Order, Inventory, Shipment'],
        schema: ['FulfillOrder', 'guard · effect · footprint'],
        provenance: 'oms.order.status · wms.stock.available · fulfillment.v2 §Fulfill order'
      },
      {
        title: 'Pay order',
        subtitle: '“Payment must be captured against the order before fulfillment.”',
        task: ['The finance operator captures payment against the confirmed order.', 'Capture must succeed on the mandate before the order can move.', 'Capturing records the payment and unlocks the order for fulfillment.'],
        concepts: ['payment', 'order', 'mandate'],
        actions: ['authorize', 'capture', 'record', 'unlock'],
        graph: ['PAYMENT', 'ORDER', 'MANDATE', 'CAPTURE', 'LEDGER'],
        graphState: 'DRAFT / 02',
        sourceKicker: 'WORKFLOW TASK DESCRIPTION',
        step: '02 / SCAN WORKFLOW',
        copy: 'A second activity adds a guard the fulfillment action depends on: payment must be captured.',
        detail: ['Pay order', 'order.status = confirmed AND mandate.active', 'payment.status := captured; order.unlocked := true', 'PayOrder → Payment, Order'],
        schema: ['PayOrder', 'mandate · capture'],
        provenance: 'oms.payment.status · oms.mandate.amount · payments.v1 §Pay order'
      },
      {
        title: 'Backorder',
        subtitle: '“When stock is short, the order is backordered instead of shipped.”',
        task: ['If stock does not cover the quantity, the order cannot ship.', 'Backordering splits the order and raises a purchase order.', 'Both FulfillOrder and BackorderOrder write the same status, but leave different futures.'],
        concepts: ['order', 'stock', 'backorder'],
        actions: ['check', 'split', 'backorder', 'notify'],
        graph: ['ORDER', 'STOCK', 'BACKORDER', 'SPLIT', 'ERP'],
        graphState: 'DRAFT / 03',
        sourceKicker: 'WORKFLOW TASK DESCRIPTION',
        step: '03 / DISAMBIGUATE',
        copy: 'The same write can denote two actions. Intent and effect classes must be separated by their futures.',
        detail: ['Fulfill vs Backorder', 'stock.available < qty AND supplier.lead_time <= sla', 'order.status := processed', 'FulfillOrder → Shipment; BackorderOrder → PurchaseOrder'],
        schema: ['FulfillOrder | BackorderOrder', 'same write · different future'],
        provenance: 'wms.stock.available · erp.purchase_order · fulfillment.v2 §Backorder'
      },
      {
        title: 'Unified workflow graph',
        subtitle: '“Three workflows now share one graph of objects, actions and writes.”',
        task: ['Merge Order, Payment, Inventory, Shipment and Ledger into shared identities.', 'Resolve repeated actions into reusable guards and effects.', 'Connect every workflow write to the system of record it updates.'],
        concepts: ['order', 'payment', 'shipment', 'ledger'],
        actions: ['merge', 'normalize', 'link', 'write'],
        graph: ['ORDER', 'PAYMENT', 'INVENTORY', 'SHIPMENT', 'LEDGER'],
        graphState: 'MERGED / 04',
        sourceKicker: 'MERGED WORKFLOW INPUT',
        step: '04 / MERGE ALL WORKFLOWS',
        copy: 'All workflow graphs and action sets are merged into one shared operating model.',
        detail: ['Normalize shared identity', 'same entity.id AND source.trusted = true', 'order.id = canonical_order.id', 'Workflow → Shared object'],
        schema: ['EnterpriseGraph', 'identity · action · system_ref'],
        provenance: '3 workflows · OMS + WMS + ERP · 59 entity types'
      },
      {
        title: 'Replay & debug',
        subtitle: '“Replay systems and documents to find and repair missing edges.”',
        task: ['Replay oms.order.status against the fulfillment rule and the payment record.', 'Compare erp.ledger.revenue with the order amount.', 'Flag a missing carrier edge, repair it, and run the action again.'],
        concepts: ['status', 'stock', 'carrier'],
        actions: ['read', 'compare', 'flag', 'repair'],
        graph: ['STATUS', 'STOCK', 'CARRIER', 'POLICY', 'LOG'],
        graphState: 'VERIFY / 05',
        sourceKicker: 'EVIDENCE REPLAY INPUT',
        step: '05 / VALIDATE ONTOLOGY',
        copy: 'Read fields, documents and logs. Re-simulate the workflows until the graph holds.',
        detail: ['Repair carrier edge', 'log.actor = warehouse_owner AND evidence.confidence > 0.9', 'shipment.carrier = log.actor', 'Shipment → Carrier.id'],
        schema: ['ValidationRun', 'source · actor · confidence'],
        provenance: 'oms.order.status · wms.stock.available · erp.ledger.revenue'
      },
      {
        title: 'Enterprise ontology',
        subtitle: '“A shared layer that every workflow can read from and write back to.”',
        task: ['Order, payment, inventory, shipment and ledger now share stable identities.', 'Actions resolve to reusable guards, owners and system writes.', 'Every new workflow can query the graph and add evidence back to it.'],
        concepts: ['order', 'payment', 'shipment', 'sla'],
        actions: ['query', 'decide', 'write', 'learn'],
        graph: ['ORDER', 'PAYMENT', 'SHIPMENT', 'SLA', 'ERP'],
        graphState: 'READY / 06',
        sourceKicker: 'PUBLISHED ONTOLOGY',
        step: '06 / PUBLISH ONTOLOGY',
        copy: 'The ontology is ready: grounded in evidence, reusable across every workflow.',
        detail: ['Write shared context', 'evidence.confidence ≥ 0.98 AND source.trusted = true', 'ontology.version = 1.0', 'Workflow → Ontology → System'],
        schema: ['EnterpriseOntology', 'identity · policy · provenance'],
        provenance: '3 workflows · 70 tables · 664 columns · 29 actions'
      }
    ];
    const statesZh = [
      { subtitle: '“库存与已到账的付款，允许订单离开仓库。”', task: ['当订单确认后，操作员检查库存与付款。', '数量必须有货，付款必须到账，订单才能发出。', '发货会预留库存、发出订单、确认收入，并启动 SLA 计时。'], copy: '读取 Activity 及其规则，抽取对象、意图以及它隐含的写入。' },
      { subtitle: '“在发货之前，付款必须对订单完成入账。”', task: ['财务操作员对已确认的订单捕获付款。', '授权必须成功，订单才能继续流转。', '入账会记录付款，并解锁订单进入发货。'], copy: '第二个 Activity 增加了一个发货 Action 所依赖的 Guard：付款必须已到账。' },
      { subtitle: '“当库存不足时，订单转为缺货补发，而不是发货。”', task: ['如果库存不足以覆盖数量，订单无法发出。', '缺货补发会拆分订单，并生成采购单。', 'FulfillOrder 与 BackorderOrder 写入相同状态，却留下不同的未来。'], copy: '同一个 delta 可能表示两个 Action。意图类与效果类必须按它们留下的未来来区分。' },
      { subtitle: '“三段工作流现在共享同一张对象、动作与写入的图。”', task: ['把 Order、Payment、Inventory、Shipment 和 Ledger 合并为共享身份。', '把重复的 Action 归并为可复用的 Guard 与 Effect。', '把每一次工作流写入连接到它更新的系统记录。'], copy: '所有工作流图与动作集合并为一张共享的运行模型。' },
      { subtitle: '“回放系统与文档，发现并修复缺失的边。”', task: ['用发货规则和付款记录回放 oms.order.status。', '把 erp.ledger.revenue 与订单金额进行比较。', '标记缺失的 carrier 边，修复它，再运行一次 Action。'], copy: '读取字段、文档与日志，反复模拟工作流，直到图成立。' },
      { subtitle: '“一张每个工作流都能读取、也能写回的共同层。”', task: ['Order、Payment、Inventory、Shipment 和 Ledger 现在共享稳定身份。', 'Actions 解析为可复用的 Guard、Owner 与系统写入。', '每个新工作流都能查询这张图，并把证据写回。'], copy: '本体已就绪：扎根于证据，可跨每个工作流复用。' }
    ];
    const kickersZh = ['WORKFLOW 任务描述', 'WORKFLOW 任务描述', 'WORKFLOW 任务描述', '已合并的 Workflow 输入', '证据回放输入', '已发布的本体'];

    const nodes = [...lab.querySelectorAll('[data-node]')];
    const inputs = [...lab.querySelectorAll('[data-input]')];
    const phases = [...lab.querySelectorAll('[data-phase]')];
    const inputPhase = lab.querySelector('[data-phase-step]');
    const playButton = lab.querySelector('[data-lab-play]');
    const playLabel = lab.querySelector('[data-lab-play-label]');
    const statusLabel = lab.querySelector('[data-lab-status]');
    const live = lab.querySelector('[data-lab-live]');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const total = states.length;
    let stage = 0;
    let playing = !reduceMotion.matches;
    let timer = 0;
    let inView = false;
    let hovering = false;
    let focusWithin = false;

    function canPlay() {
      return playing && inView && !hovering && !focusWithin && !document.hidden && stage < total - 1;
    }
    function stopTimer() {
      if (!timer) return;
      window.clearInterval(timer);
      timer = 0;
    }
    function startTimer() {
      stopTimer();
      if (!canPlay()) return;
      timer = window.setInterval(() => render(Math.min(stage + 1, total - 1)), 6500);
    }
    function updateControls() {
      if (playLabel) {
        const replay = !playing && stage === total - 1;
        playLabel.textContent = replay ? pick('Replay', '重播') : playing ? pick('Pause', '暂停') : pick('Play', '播放');
      }
      if (playButton) {
        playButton.setAttribute('aria-pressed', String(playing));
        playButton.setAttribute('aria-label', playing ? 'Pause the live trace' : 'Play the live trace');
      }
      if (statusLabel) statusLabel.textContent = playing ? pick('Simulating', '模拟中') : pick('Paused', '已暂停');
    }
    function render(next, options = {}) {
      stage = next;
      const data = states[stage];
      const zh = language === 'zh' ? statesZh[stage] : null;
      lab.dataset.stage = String(stage);

      inputs.forEach((card, index) => {
        const active = index === stage && stage < 3;
        card.classList.toggle('is-active', active);
        if (active) card.setAttribute('aria-current', 'step');
        else card.removeAttribute('aria-current');
        const status = card.querySelector('[data-input-state]');
        if (status) {
          status.textContent = active
            ? pick('Reading', '正在读取')
            : stage >= 3
              ? pick('Induced ✓', '已归纳 ✓')
              : pick('Queued', '等待归纳');
        }
      });
      phases.forEach(button => {
        const on = Number(button.dataset.phase) === stage;
        button.classList.toggle('is-active', on);
        button.setAttribute('aria-pressed', String(on));
      });
      if (inputPhase) {
        inputPhase.classList.toggle('is-active', stage < 3);
        inputPhase.setAttribute('aria-pressed', String(stage < 3));
      }

      const kicker = lab.querySelector('[data-lab-source-kicker]');
      if (kicker) kicker.textContent = language === 'zh' ? kickersZh[stage] : data.sourceKicker;
      lab.querySelector('[data-lab-title]').textContent = data.title;
      lab.querySelector('[data-lab-subtitle]').textContent = zh?.subtitle ?? data.subtitle;
      lab.querySelectorAll('[data-task-line]').forEach((line, index) => {
        line.textContent = (zh?.task ?? data.task)[index];
      });
      lab.querySelector('[data-lab-concepts]').innerHTML = data.concepts.map(item => `<b>${item}</b>`).join('');
      lab.querySelector('[data-lab-actions]').innerHTML = data.actions.map(item => `<b>${item}</b>`).join('');
      nodes.forEach((node, index) => {
        const label = node.querySelector('text');
        if (label) label.textContent = data.graph[index];
      });
      lab.querySelector('[data-lab-graph-state]').textContent = data.graphState;
      lab.querySelector('[data-lab-action-title]').textContent = data.detail[0];
      lab.querySelector('[data-lab-guard]').textContent = data.detail[1];
      lab.querySelector('[data-lab-effect]').textContent = data.detail[2];
      lab.querySelector('[data-lab-writes]').textContent = data.detail[3];
      lab.querySelector('[data-lab-provenance]').textContent = data.provenance;
      lab.querySelector('[data-lab-step]').textContent = data.step;
      lab.querySelector('[data-lab-copy]').textContent = zh?.copy ?? data.copy;
      if (options.announce && live) live.textContent = `${data.step}: ${data.title}`;
      lab.classList.remove('is-updating');
      void lab.offsetWidth;
      lab.classList.add('is-updating');
      window.setTimeout(() => lab.classList.remove('is-updating'), 520);
      if (stage >= total - 1) {
        playing = false;
        stopTimer();
      }
      updateControls();
      if (canPlay()) startTimer();
      else stopTimer();
    }
    function pause() {
      playing = false;
      stopTimer();
      updateControls();
    }
    function togglePlay() {
      if (stage === total - 1) {
        playing = true;
        render(0);
        return;
      }
      playing = !playing;
      if (playing) startTimer();
      else stopTimer();
      updateControls();
    }

    inputs.forEach(card => card.addEventListener('click', () => {
      pause();
      render(Number(card.dataset.input), { announce: true });
    }));
    phases.forEach(button => button.addEventListener('click', () => {
      pause();
      render(Number(button.dataset.phase), { announce: true });
    }));
    inputPhase?.addEventListener('click', () => {
      pause();
      render(0, { announce: true });
    });
    inputPhase?.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      pause();
      render(0, { announce: true });
    });
    if (inputPhase) {
      inputPhase.tabIndex = 0;
      inputPhase.setAttribute('role', 'button');
    }
    playButton?.addEventListener('click', togglePlay);
    lab.addEventListener('mouseenter', () => { hovering = true; stopTimer(); });
    lab.addEventListener('mouseleave', () => { hovering = false; startTimer(); });
    lab.addEventListener('focusin', () => { focusWithin = true; stopTimer(); });
    lab.addEventListener('focusout', event => {
      if (lab.contains(event.relatedTarget)) return;
      focusWithin = false;
      startTimer();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopTimer();
      else startTimer();
    });
    reduceMotion.addEventListener?.('change', event => {
      if (!event.matches) return;
      playing = false;
      stopTimer();
      updateControls();
    });
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        inView = entries.some(entry => entry.isIntersecting);
        if (inView) startTimer();
        else stopTimer();
      }, { threshold: .12 });
      observer.observe(lab);
    } else {
      inView = true;
      startTimer();
    }

    render(0);
    hooks.push(() => render(stage));
  }

  /* ------------------------------------------------------------- motion */
  const motionPlates = [...document.querySelectorAll('[data-motion]')];
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const replayButton = document.querySelector('[data-replay]');
  const transitionPlate = document.querySelector('.transition-plate');
  if ('IntersectionObserver' in window && !reduceQuery.matches) {
    const motionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-live');
        motionObserver.unobserve(entry.target);
      });
    }, { threshold: .28 });
    motionPlates.forEach(el => motionObserver.observe(el));
  } else {
    motionPlates.forEach(el => el.classList.add('is-live'));
  }
  replayButton?.addEventListener('click', () => {
    if (!transitionPlate) return;
    transitionPlate.classList.remove('is-live');
    void transitionPlate.offsetWidth;
    transitionPlate.classList.add('is-live');
  });

  /* ------------------------------------------------------------ startup */
  try {
    const query = new URLSearchParams(window.location.search).get('lang');
    if (query === 'en' || query === 'zh') language = query;
    else language = localStorage.getItem('ontomosaic-enterprise-language-v4') || language;
  } catch { /* default language */ }
  setLanguage(language);
})();
