// Odoo Report Designer PWA Core Logic
const STORAGE_KEY = 'odoo_report_designer_state_v1';

const COMPONENT_DEFAULTS = {
  header: {
    label: 'Firmenkopf',
    qweb: 'res_company',
    content: '<div style="display:flex;justify-content:space-between;border-bottom:2px solid #714B67;padding-bottom:8px;"><div><strong>Musterfirma GmbH</strong><br/>Musterstraße 1, 10115 Berlin</div><div style="text-align:right;">USt-IdNr.: DE123456789<br/>info@musterfirma.de</div></div>',
    fontSize: 11,
    align: 'left'
  },
  address: {
    label: 'Empfängeradresse',
    qweb: 'doc.partner_id',
    content: 'Kunde AG<br/>z.Hd. Max Mustermann<br/>Industriepark 42<br/>80331 München',
    fontSize: 12,
    align: 'left'
  },
  title: {
    label: 'Dokumenttitel',
    qweb: 'doc.name',
    content: 'Angebot #SO0042',
    fontSize: 20,
    align: 'left'
  },
  meta: {
    label: 'Metadaten',
    qweb: 'doc.date_order',
    content: '<strong>Belegdatum:</strong> 03.12.2026 &nbsp;|&nbsp; <strong>Kundenreferenz:</strong> PO-9981 &nbsp;|&nbsp; <strong>Bearbeiter:</strong> A. Weber',
    fontSize: 11,
    align: 'left'
  },
  table: {
    label: 'Positionstabelle',
    qweb: 'doc.order_line',
    content: `<table class="qweb-table">
      <thead><tr><th>Pos.</th><th>Beschreibung</th><th style="text-align:right;">Menge</th><th style="text-align:right;">Einzelpreis</th><th style="text-align:right;">Gesamt</th></tr></thead>
      <tbody>
        <tr><td>1</td><td>Odoo Enterprise Implementierung</td><td style="text-align:right;">10,0 Std.</td><td style="text-align:right;">145,00 €</td><td style="text-align:right;">1.450,00 €</td></tr>
        <tr><td>2</td><td>QWeb Custom Report Entwicklung</td><td style="text-align:right;">4,0 Std.</td><td style="text-align:right;">145,00 €</td><td style="text-align:right;">580,00 €</td></tr>
      </tbody>
    </table>`,
    fontSize: 12,
    align: 'left'
  },
  totals: {
    label: 'Summenblock',
    qweb: 'doc.amount_total',
    content: `<table class="qweb-totals">
      <tr><td>Nettobetrag:</td><td style="text-align:right;">2.030,00 €</td></tr>
      <tr><td>MwSt. (19%):</td><td style="text-align:right;">385,70 €</td></tr>
      <tr class="total-row"><td>Gesamtbetrag:</td><td style="text-align:right;">2.415,70 €</td></tr>
    </table>`,
    fontSize: 12,
    align: 'right'
  },
  text: {
    label: 'Hinweistext',
    qweb: 'doc.note',
    content: 'Zahlungsziel: 14 Tage netto ohne Abzug. Vielen Dank für Ihren Auftrag!',
    fontSize: 11,
    align: 'left'
  },
  signature: {
    label: 'Unterschrift',
    qweb: 'doc.signature',
    content: '<div style="margin-top:24px;display:flex;justify-content:space-between;"><div>_______________________<br/>Ort, Datum</div><div>_______________________<br/>Rechtsverbindliche Unterschrift</div></div>',
    fontSize: 11,
    align: 'left'
  }
};

let state = {
  reportName: 'report_saleorder_custom',
  model: 'sale.order',
  blocks: [],
  selectedId: null
};

// DOM Elements
const canvas = document.getElementById('a4-canvas');
const xmlPreview = document.getElementById('xml-preview');
const inspectorEmpty = document.getElementById('inspector-empty');
const inspectorForm = document.getElementById('inspector-form');

// Initialize
function init() {
  loadState();
  if (state.blocks.length === 0) {
    loadPreset('sale');
  } else {
    render();
  }
  bindEvents();
  registerServiceWorker();
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      state = JSON.parse(saved);
      document.getElementById('report-name').value = state.reportName;
      document.getElementById('report-model').value = state.model;
    }
  } catch (e) {
    console.warn('Fehler beim Laden aus LocalStorage:', e);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const badge = document.getElementById('status-badge');
  badge.textContent = 'Gespeichert (' + new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) + ')';
}

function addBlock(type) {
  const def = COMPONENT_DEFAULTS[type];
  if (!def) return;
  const block = {
    id: 'blk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    type,
    label: def.label,
    qweb: def.qweb,
    content: def.content,
    fontSize: def.fontSize,
    align: def.align
  };
  state.blocks.push(block);
  state.selectedId = block.id;
  saveState();
  render();
}

function loadPreset(presetType) {
  state.blocks = [];
  if (presetType === 'sale') {
    state.reportName = 'report_saleorder_custom';
    state.model = 'sale.order';
    ['header', 'address', 'title', 'meta', 'table', 'totals', 'text'].forEach(addBlock);
  } else if (presetType === 'invoice') {
    state.reportName = 'report_invoice_custom';
    state.model = 'account.move';
    ['header', 'address', 'title', 'meta', 'table', 'totals', 'text'].forEach(addBlock);
    state.blocks[2].content = 'Rechnung #INV/2026/0018';
    state.blocks[4].qweb = 'doc.invoice_line_ids';
  }
  document.getElementById('report-name').value = state.reportName;
  document.getElementById('report-model').value = state.model;
  state.selectedId = null;
  saveState();
  render();
}

function render() {
  canvas.innerHTML = '';
  state.blocks.forEach(block => {
    const el = document.createElement('div');
    el.className = 'report-block' + (block.id === state.selectedId ? ' selected' : '');
    el.style.fontSize = block.fontSize + 'px';
    el.style.textAlign = block.align;
    el.innerHTML = block.content;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      state.selectedId = block.id;
      render();
    });
    canvas.appendChild(el);
  });

  renderInspector();
  xmlPreview.textContent = generateQWebXML();
}

function renderInspector() {
  const block = state.blocks.find(b => b.id === state.selectedId);
  if (!block) {
    inspectorEmpty.classList.remove('hidden');
    inspectorForm.classList.add('hidden');
    return;
  }
  inspectorEmpty.classList.add('hidden');
  inspectorForm.classList.remove('hidden');

  document.getElementById('prop-type').value = block.type;
  document.getElementById('prop-label').value = block.label;
  document.getElementById('prop-qweb').value = block.qweb;
  document.getElementById('prop-content').value = block.content;
  document.getElementById('prop-fontsize').value = block.fontSize;
  document.getElementById('prop-align').value = block.align;
}

function generateQWebXML() {
  const repName = state.reportName || 'report_custom';
  const model = state.model || 'sale.order';

  const bodyBlocks = state.blocks.map(b => {
    const style = `font-size: ${b.fontSize}px; text-align: ${b.align}; margin-bottom: 12px;`;
    if (b.type === 'table') {
      return `          <!-- ${b.label} -->
          <table class="table table-sm o_main_table" style="${style}">
            <thead>
              <tr>
                <th>Beschreibung</th>
                <th class="text-right">Menge</th>
                <th class="text-right">Einzelpreis</th>
                <th class="text-right">Gesamt</th>
              </tr>
            </thead>
            <tbody>
              <t t-foreach="${b.qweb || 'doc.order_line'}" t-as="line">
                <tr>
                  <td><span t-field="line.name"/></td>
                  <td class="text-right"><span t-field="line.product_uom_qty"/></td>
                  <td class="text-right"><span t-field="line.price_unit"/></td>
                  <td class="text-right"><span t-field="line.price_subtotal"/></td>
                </tr>
              </t>
            </tbody>
          </table>`;
    }
    return `
  // ${b.label}
  <div>...</div>
          <div style="${style}" t-field="${b.qweb || 'doc.name'}">
            ${b.content.replace(/<[^>]*>?/gm, '').trim()}
          </div>`;
  }).join('

');

  return `<?xml version="1.0" encoding="utf-8"?>
<odoo>
  <template id="${repName}">
    <t t-call="web.html_container">
      <t t-foreach="docs" t-as="doc">
        <t t-call="web.external_layout">
          <div class="page">
${bodyBlocks}
          </div>
        </t>
      </t>
    </t>
  </template>

  <record id="action_${repName}" model="ir.actions.report">
    <field name="name">${repName}</field>
    <field name="model">${model}</field>
    <field name="report_type">qweb-pdf</field>
    <field name="report_name">${repName}</field>
    <field name="report_file">${repName}</field>
    <field name="binding_model_id" ref="model_${model.replace('.', '_')}"/>
    <field name="binding_type">report</field>
  </record>
</odoo>`;
}

function bindEvents() {
  // Drag & Drop + Click on Components
  document.querySelectorAll('.comp-item').forEach(item => {
    item.addEventListener('click', () => addBlock(item.dataset.type));
    item.addEventListener('dragstart', e => {
      e.dataTransfer.setData('text/plain', item.dataset.type);
    });
  });

  canvas.addEventListener('dragover', e => {
    e.preventDefault();
    canvas.classList.add('drag-over');
  });

  canvas.addEventListener('dragleave', () => canvas.classList.remove('drag-over'));

  canvas.addEventListener('drop', e => {
    e.preventDefault();
    canvas.classList.remove('drag-over');
    const type = e.dataTransfer.getData('text/plain');
    if (type) addBlock(type);
  });

  canvas.addEventListener('click', () => {
    state.selectedId = null;
    render();
  });

  // Inspector inputs
  ['prop-label', 'prop-qweb', 'prop-content', 'prop-fontsize', 'prop-align'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => {
      const block = state.blocks.find(b => b.id === state.selectedId);
      if (!block) return;
      block.label = document.getElementById('prop-label').value;
      block.qweb = document.getElementById('prop-qweb').value;
      block.content = document.getElementById('prop-content').value;
      block.fontSize = parseInt(document.getElementById('prop-fontsize').value, 10) || 12;
      block.align = document.getElementById('prop-align').value;
      saveState();
      render();
    });
  });

  // Move / Delete block
  document.getElementById('btn-move-up').addEventListener('click', () => {
    const idx = state.blocks.findIndex(b => b.id === state.selectedId);
    if (idx > 0) {
      [state.blocks[idx - 1], state.blocks[idx]] = [state.blocks[idx], state.blocks[idx - 1]];
      saveState();
      render();
    }
  });

  document.getElementById('btn-move-down').addEventListener('click', () => {
    const idx = state.blocks.findIndex(b => b.id === state.selectedId);
    if (idx >= 0 && idx < state.blocks.length - 1) {
      [state.blocks[idx + 1], state.blocks[idx]] = [state.blocks[idx], state.blocks[idx + 1]];
      saveState();
      render();
    }
  });

  document.getElementById('btn-delete-block').addEventListener('click', () => {
    state.blocks = state.blocks.filter(b => b.id !== state.selectedId);
    state.selectedId = null;
    saveState();
    render();
  });

  // Report metadata
  document.getElementById('report-name').addEventListener('input', e => {
    state.reportName = e.target.value;
    saveState();
    xmlPreview.textContent = generateQWebXML();
  });

  document.getElementById('report-model').addEventListener('input', e => {
    state.model = e.target.value;
    saveState();
    xmlPreview.textContent = generateQWebXML();
  });

  // Presets
  document.querySelectorAll('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => loadPreset(btn.dataset.preset));
  });

  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
  });

  // Toolbar Actions
  document.getElementById('btn-new').addEventListener('click', () => {
    if (confirm('Aktuellen Entwurf leeren?')) {
      state.blocks = [];
      state.selectedId = null;
      saveState();
      render();
    }
  });

  document.getElementById('btn-export-xml').addEventListener('click', () => {
    const xml = generateQWebXML();
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.reportName || 'odoo_report'}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('btn-copy-xml').addEventListener('click', () => {
    navigator.clipboard.writeText(generateQWebXML());
    alert('QWeb XML in die Zwischenablage kopiert!');
  });

  document.getElementById('btn-print').addEventListener('click', () => window.print());

  document.getElementById('btn-import').addEventListener('click', () => {
    document.getElementById('file-import').click();
  });

  document.getElementById('file-import').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const text = ev.target.result;
      state.blocks.push({
        id: 'blk_' + Date.now(),
        type: 'text',
        label: 'Importiertes XML (' + file.name + ')',
        qweb: 'doc.name',
        content: '<pre style="font-size:10px;white-space:pre-wrap;">' + text.replace(/</g, '&lt;') + '</pre>',
        fontSize: 10,
        align: 'left'
      });
      saveState();
      render();
    };
    reader.readAsText(file);
  });

  // PWA Install Prompt
  let deferredPrompt;
  const installBtn = document.getElementById('btn-install');
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.classList.remove('hidden');
  });

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.classList.add('hidden');
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(err => {
      console.warn('Service Worker Registrierung fehlgeschlagen:', err);
    });
  }
}

init();
