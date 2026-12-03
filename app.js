(function () {
  "use strict";

  var STORAGE_KEY = "odoo_report_designer_state_v2";

  var COMPONENT_DEFAULTS = {
    header: {
      label: "Firmenkopf",
      qweb: "res_company",
      content: "<div style=\"display:flex;justify-content:space-between;border-bottom:2px solid #714B67;padding-bottom:8px;\"><div><strong>Musterfirma GmbH</strong><br/>Musterstrasse 1, 10115 Berlin</div><div style=\"text-align:right;\">USt-IdNr.: DE123456789<br/>info@musterfirma.de</div></div>",
      fontSize: 11,
      align: "left"
    },
    address: {
      label: "Empfaengeradresse",
      qweb: "doc.partner_id",
      content: "Kunde AG<br/>z.Hd. Max Mustermann<br/>Industriepark 42<br/>80331 Muenchen",
      fontSize: 12,
      align: "left"
    },
    title: {
      label: "Dokumenttitel",
      qweb: "doc.name",
      content: "Angebot #SO0042",
      fontSize: 20,
      align: "left"
    },
    meta: {
      label: "Metadaten",
      qweb: "doc.date_order",
      content: "<strong>Belegdatum:</strong> 03.12.2026 &nbsp;|&nbsp; <strong>Referenz:</strong> PO-9981 &nbsp;|&nbsp; <strong>Bearbeiter:</strong> A. Weber",
      fontSize: 11,
      align: "left"
    },
    table: {
      label: "Positionstabelle",
      qweb: "doc.order_line",
      content: "<table class=\"qweb-table\"><thead><tr><th>Pos.</th><th>Beschreibung</th><th style=\"text-align:right;\">Menge</th><th style=\"text-align:right;\">Einzelpreis</th><th style=\"text-align:right;\">Gesamt</th></tr></thead><tbody><tr><td>1</td><td>Odoo Implementierung</td><td style=\"text-align:right;\">10,0 Std.</td><td style=\"text-align:right;\">145,00 EUR</td><td style=\"text-align:right;\">1.450,00 EUR</td></tr><tr><td>2</td><td>QWeb Custom Report</td><td style=\"text-align:right;\">4,0 Std.</td><td style=\"text-align:right;\">145,00 EUR</td><td style=\"text-align:right;\">580,00 EUR</td></tr></tbody></table>",
      fontSize: 12,
      align: "left"
    },
    totals: {
      label: "Summenblock",
      qweb: "doc.amount_total",
      content: "<table class=\"qweb-totals\"><tr><td>Nettobetrag:</td><td style=\"text-align:right;\">2.030,00 EUR</td></tr><tr><td>MwSt. (19%):</td><td style=\"text-align:right;\">385,70 EUR</td></tr><tr class=\"total-row\"><td>Gesamtbetrag:</td><td style=\"text-align:right;\">2.415,70 EUR</td></tr></table>",
      fontSize: 12,
      align: "right"
    },
    text: {
      label: "Hinweistext",
      qweb: "doc.note",
      content: "Zahlungsziel: 14 Tage netto ohne Abzug. Vielen Dank fuer Ihren Auftrag!",
      fontSize: 11,
      align: "left"
    },
    signature: {
      label: "Unterschrift",
      qweb: "doc.signature",
      content: "<div style=\"margin-top:24px;display:flex;justify-content:space-between;\"><div>_______________________<br/>Ort, Datum</div><div>_______________________<br/>Unterschrift</div></div>",
      fontSize: 11,
      align: "left"
    }
  };

  var state = {
    reportName: "report_saleorder_custom",
    model: "sale.order",
    blocks: [],
    selectedId: null
  };

  var dom = {};

  function cacheDom() {
    dom.canvas = document.getElementById("a4-canvas");
    dom.xmlPreview = document.getElementById("xml-preview");
    dom.inspectorEmpty = document.getElementById("inspector-empty");
    dom.inspectorForm = document.getElementById("inspector-form");
    dom.reportName = document.getElementById("report-name");
    dom.reportModel = document.getElementById("report-model");
    dom.statusBadge = document.getElementById("status-badge");
    dom.propType = document.getElementById("prop-type");
    dom.propLabel = document.getElementById("prop-label");
    dom.propQweb = document.getElementById("prop-qweb");
    dom.propContent = document.getElementById("prop-content");
    dom.propFontsize = document.getElementById("prop-fontsize");
    dom.propAlign = document.getElementById("prop-align");
    dom.fileImport = document.getElementById("file-import");
    dom.installBtn = document.getElementById("btn-install");
  }

  function createBlock(type) {
    var def = COMPONENT_DEFAULTS[type];
    if (!def) {
      return null;
    }
    return {
      id: "blk_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
      type: type,
      label: def.label,
      qweb: def.qweb,
      content: def.content,
      fontSize: def.fontSize,
      align: def.align
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return false;
      }
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.blocks)) {
        return false;
      }
      state.reportName = typeof parsed.reportName === "string" ? parsed.reportName : "report_saleorder_custom";
      state.model = typeof parsed.model === "string" ? parsed.model : "sale.order";
      state.blocks = parsed.blocks;
      state.selectedId = parsed.selectedId || null;

      if (dom.reportName) {
        dom.reportName.value = state.reportName;
      }
      if (dom.reportModel) {
        dom.reportModel.value = state.model;
      }
      return true;
    } catch (err) {
      console.warn("LocalStorage konnte nicht gelesen werden:", err);
      return false;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (dom.statusBadge) {
        var now = new Date();
        var hh = String(now.getHours()).padStart(2, "0");
        var mm = String(now.getMinutes()).padStart(2, "0");
        dom.statusBadge.textContent = "Gespeichert (" + hh + ":" + mm + ")";
      }
    } catch (err) {
      console.warn("LocalStorage konnte nicht gespeichert werden:", err);
    }
  }

  function addBlock(type) {
    var block = createBlock(type);
    if (!block) {
      return;
    }
    state.blocks.push(block);
    state.selectedId = block.id;
    saveState();
    render();
  }

  function loadPreset(presetType) {
    var types = ["header", "address", "title", "meta", "table", "totals", "text"];
    var nextBlocks = [];
    var i;

    for (i = 0; i < types.length; i += 1) {
      var b = createBlock(types[i]);
      if (b) {
        nextBlocks.push(b);
      }
    }

    if (presetType === "invoice") {
      state.reportName = "report_invoice_custom";
      state.model = "account.move";
      if (nextBlocks[2]) {
        nextBlocks[2].content = "Rechnung #INV/2026/0018";
      }
      if (nextBlocks[4]) {
        nextBlocks[4].qweb = "doc.invoice_line_ids";
      }
    } else {
      state.reportName = "report_saleorder_custom";
      state.model = "sale.order";
    }

    state.blocks = nextBlocks;
    state.selectedId = null;

    if (dom.reportName) {
      dom.reportName.value = state.reportName;
    }
    if (dom.reportModel) {
      dom.reportModel.value = state.model;
    }

    saveState();
    render();
  }

  function escapeXml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stripHtml(html) {
    return String(html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }

  function generateQWebXML() {
    var repName = (state.reportName || "report_custom").trim();
    var model = (state.model || "sale.order").trim();
    var modelRef = "model_" + model.replace(/[^a-zA-Z0-9_]/g, "_");

    var bodyParts = state.blocks.map(function (b) {
      var style = "font-size: " + (b.fontSize || 12) + "px; text-align: " + (b.align || "left") + "; margin-bottom: 12px;";
      var qwebExpr = escapeXml(b.qweb || "doc.name");

      if (b.type === "table") {
        return [
          "          <!-- " + escapeXml(b.label) + " -->",
          "          <table class=\"table table-sm o_main_table\" style=\"" + style + "\">",
          "            <thead>",
          "              <tr>",
          "                <th>Beschreibung</th>",
          "                <th class=\"text-right\">Menge</th>",
          "                <th class=\"text-right\">Einzelpreis</th>",
          "                <th class=\"text-right\">Gesamt</th>",
          "              </tr>",
          "            </thead>",
          "            <tbody>",
          "              <t t-foreach=\"" + qwebExpr + "\" t-as=\"line\">",
          "                <tr>",
          "                  <td><span t-field=\"line.name\"/></td>",
          "                  <td class=\"text-right\"><span t-field=\"line.product_uom_qty\"/></td>",
          "                  <td class=\"text-right\"><span t-field=\"line.price_unit\"/></td>",
          "                  <td class=\"text-right\"><span t-field=\"line.price_subtotal\"/></td>",
          "                </tr>",
          "              </t>",
          "            </tbody>",
          "          </table>"
        ].join("\n");
      }

      return [
        "          <!-- " + escapeXml(b.label) + " -->",
        "          <div style=\"" + style + "\" t-field=\"" + qwebExpr + "\">",
        "            " + escapeXml(stripHtml(b.content)),
        "          </div>"
      ].join("\n");
    });

    return [
      "<?xml version=\"1.0\" encoding=\"utf-8\"?>",
      "<odoo>",
      "  <template id=\"" + escapeXml(repName) + "\">",
      "    <t t-call=\"web.html_container\">",
      "      <t t-foreach=\"docs\" t-as=\"doc\">",
      "        <t t-call=\"web.external_layout\">",
      "          <div class=\"page\">",
      bodyParts.join("\n\n"),
      "          </div>",
      "        </t>",
      "      </t>",
      "    </t>",
      "  </template>",
      "",
      "  <record id=\"action_" + escapeXml(repName) + "\" model=\"ir.actions.report\">",
      "    <field name=\"name\">" + escapeXml(repName) + "</field>",
      "    <field name=\"model\">" + escapeXml(model) + "</field>",
      "    <field name=\"report_type\">qweb-pdf</field>",
      "    <field name=\"report_name\">" + escapeXml(repName) + "</field>",
      "    <field name=\"report_file\">" + escapeXml(repName) + "</field>",
      "    <field name=\"binding_model_id\" ref=\"" + escapeXml(modelRef) + "\"/>",
      "    <field name=\"binding_type\">report</field>",
      "  </record>",
      "</odoo>"
    ].join("\n");
  }

  function renderInspector() {
    var block = null;
    var i;
    for (i = 0; i < state.blocks.length; i += 1) {
      if (state.blocks[i].id === state.selectedId) {
        block = state.blocks[i];
        break;
      }
    }

    if (!block) {
      if (dom.inspectorEmpty) {
        dom.inspectorEmpty.classList.remove("hidden");
      }
      if (dom.inspectorForm) {
        dom.inspectorForm.classList.add("hidden");
      }
      return;
    }

    if (dom.inspectorEmpty) {
      dom.inspectorEmpty.classList.add("hidden");
    }
    if (dom.inspectorForm) {
      dom.inspectorForm.classList.remove("hidden");
    }

    dom.propType.value = block.type;
    dom.propLabel.value = block.label;
    dom.propQweb.value = block.qweb;
    dom.propContent.value = block.content;
    dom.propFontsize.value = block.fontSize;
    dom.propAlign.value = block.align;
  }

  function render() {
    if (!dom.canvas) {
      return;
    }

    dom.canvas.innerHTML = "";
    var i;
    for (i = 0; i < state.blocks.length; i += 1) {
      (function (block) {
        var el = document.createElement("div");
        el.className = "report-block" + (block.id === state.selectedId ? " selected" : "");
        el.style.fontSize = (block.fontSize || 12) + "px";
        el.style.textAlign = block.align || "left";
        el.innerHTML = block.content;
        el.addEventListener("click", function (ev) {
          ev.stopPropagation();
          state.selectedId = block.id;
          render();
        });
        dom.canvas.appendChild(el);
      })(state.blocks[i]);
    }

    renderInspector();

    if (dom.xmlPreview) {
      dom.xmlPreview.textContent = generateQWebXML();
    }
  }

  function updateSelectedFromForm() {
    var i;
    for (i = 0; i < state.blocks.length; i += 1) {
      if (state.blocks[i].id === state.selectedId) {
        state.blocks[i].label = dom.propLabel.value;
        state.blocks[i].qweb = dom.propQweb.value;
        state.blocks[i].content = dom.propContent.value;
        state.blocks[i].fontSize = parseInt(dom.propFontsize.value, 10) || 12;
        state.blocks[i].align = dom.propAlign.value || "left";
        saveState();
        render();
        break;
      }
    }
  }

  function bindEvents() {
    var compItems = document.querySelectorAll(".comp-item");
    var i;
    for (i = 0; i < compItems.length; i += 1) {
      (function (item) {
        item.addEventListener("click", function () {
          addBlock(item.getAttribute("data-type"));
        });
        item.addEventListener("dragstart", function (ev) {
          if (ev.dataTransfer) {
            ev.dataTransfer.setData("text/plain", item.getAttribute("data-type") || "");
          }
        });
      })(compItems[i]);
    }

    if (dom.canvas) {
      dom.canvas.addEventListener("dragover", function (ev) {
        ev.preventDefault();
        dom.canvas.classList.add("drag-over");
      });

      dom.canvas.addEventListener("dragleave", function () {
        dom.canvas.classList.remove("drag-over");
      });

      dom.canvas.addEventListener("drop", function (ev) {
        ev.preventDefault();
        dom.canvas.classList.remove("drag-over");
        var type = ev.dataTransfer ? ev.dataTransfer.getData("text/plain") : "";
        if (type) {
          addBlock(type);
        }
      });

      dom.canvas.addEventListener("click", function () {
        state.selectedId = null;
        render();
      });
    }

    var formInputs = [dom.propLabel, dom.propQweb, dom.propContent, dom.propFontsize, dom.propAlign];
    for (i = 0; i < formInputs.length; i += 1) {
      if (formInputs[i]) {
        formInputs[i].addEventListener("input", updateSelectedFromForm);
        formInputs[i].addEventListener("change", updateSelectedFromForm);
      }
    }

    var btnUp = document.getElementById("btn-move-up");
    if (btnUp) {
      btnUp.addEventListener("click", function () {
        var idx = -1;
        var k;
        for (k = 0; k < state.blocks.length; k += 1) {
          if (state.blocks[k].id === state.selectedId) {
            idx = k;
            break;
          }
        }
        if (idx > 0) {
          var tmp = state.blocks[idx - 1];
          state.blocks[idx - 1] = state.blocks[idx];
          state.blocks[idx] = tmp;
          saveState();
          render();
        }
      });
    }

    var btnDown = document.getElementById("btn-move-down");
    if (btnDown) {
      btnDown.addEventListener("click", function () {
        var idx = -1;
        var k;
        for (k = 0; k < state.blocks.length; k += 1) {
          if (state.blocks[k].id === state.selectedId) {
            idx = k;
            break;
          }
        }
        if (idx >= 0 && idx < state.blocks.length - 1) {
          var tmp = state.blocks[idx + 1];
          state.blocks[idx + 1] = state.blocks[idx];
          state.blocks[idx] = tmp;
          saveState();
          render();
        }
      });
    }

    var btnDelete = document.getElementById("btn-delete-block");
    if (btnDelete) {
      btnDelete.addEventListener("click", function () {
        state.blocks = state.blocks.filter(function (b) {
          return b.id !== state.selectedId;
        });
        state.selectedId = null;
        saveState();
        render();
      });
    }

    if (dom.reportName) {
      dom.reportName.addEventListener("input", function () {
        state.reportName = dom.reportName.value;
        saveState();
        if (dom.xmlPreview) {
          dom.xmlPreview.textContent = generateQWebXML();
        }
      });
    }

    if (dom.reportModel) {
      dom.reportModel.addEventListener("input", function () {
        state.model = dom.reportModel.value;
        saveState();
        if (dom.xmlPreview) {
          dom.xmlPreview.textContent = generateQWebXML();
        }
      });
    }

    var presetBtns = document.querySelectorAll("[data-preset]");
    for (i = 0; i < presetBtns.length; i += 1) {
      (function (btn) {
        btn.addEventListener("click", function () {
          loadPreset(btn.getAttribute("data-preset"));
        });
      })(presetBtns[i]);
    }

    var tabBtns = document.querySelectorAll(".tab-btn");
    for (i = 0; i < tabBtns.length; i += 1) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var target = btn.getAttribute("data-tab");
          var allBtns = document.querySelectorAll(".tab-btn");
          var allContents = document.querySelectorAll(".tab-content");
          var j;
          for (j = 0; j < allBtns.length; j += 1) {
            allBtns[j].classList.remove("active");
          }
          for (j = 0; j < allContents.length; j += 1) {
            allContents[j].classList.remove("active");
          }
          btn.classList.add("active");
          var tabPanel = document.getElementById("tab-" + target);
          if (tabPanel) {
            tabPanel.classList.add("active");
          }
        });
      })(tabBtns[i]);
    }

    var btnNew = document.getElementById("btn-new");
    if (btnNew) {
      btnNew.addEventListener("click", function () {
        if (window.confirm("Aktuellen Entwurf leeren?")) {
          state.blocks = [];
          state.selectedId = null;
          saveState();
          render();
        }
      });
    }

    var btnExport = document.getElementById("btn-export-xml");
    if (btnExport) {
      btnExport.addEventListener("click", function () {
        var xml = generateQWebXML();
        var blob = new Blob([xml], { type: "application/xml;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = (state.reportName || "odoo_report") + ".xml";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }

    var btnCopy = document.getElementById("btn-copy-xml");
    if (btnCopy) {
      btnCopy.addEventListener("click", function () {
        var xml = generateQWebXML();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(xml).then(function () {
            window.alert("QWeb XML in die Zwischenablage kopiert!");
          }).catch(function () {
            window.alert("Kopieren fehlgeschlagen. Bitte manuell aus dem Tab kopieren.");
          });
        }
      });
    }

    var btnPrint = document.getElementById("btn-print");
    if (btnPrint) {
      btnPrint.addEventListener("click", function () {
        window.print();
      });
    }

    var btnImport = document.getElementById("btn-import");
    if (btnImport && dom.fileImport) {
      btnImport.addEventListener("click", function () {
        dom.fileImport.click();
      });

      dom.fileImport.addEventListener("change", function (ev) {
        var file = ev.target.files && ev.target.files[0];
        if (!file) {
          return;
        }
        var reader = new FileReader();
        reader.onload = function (loadEv) {
          var text = String(loadEv.target.result || "");
          state.blocks.push({
            id: "blk_" + Date.now(),
            type: "text",
            label: "Importiertes XML (" + file.name + ")",
            qweb: "doc.name",
            content: "<pre style=\"font-size:10px;white-space:pre-wrap;\">" + escapeXml(text) + "</pre>",
            fontSize: 10,
            align: "left"
          });
          saveState();
          render();
        };
        reader.readAsText(file);
        ev.target.value = "";
      });
    }

    var deferredPrompt = null;
    window.addEventListener("beforeinstallprompt", function (ev) {
      ev.preventDefault();
      deferredPrompt = ev;
      if (dom.installBtn) {
        dom.installBtn.classList.remove("hidden");
      }
    });

    if (dom.installBtn) {
      dom.installBtn.addEventListener("click", function () {
        if (!deferredPrompt) {
          return;
        }
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () {
          deferredPrompt = null;
          dom.installBtn.classList.add("hidden");
        });
      });
    }
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function (err) {
          console.warn("Service Worker Registrierung fehlgeschlagen:", err);
        });
      });
    }
  }

  function init() {
    cacheDom();
    bindEvents();
    var restored = loadState();
    if (!restored || state.blocks.length === 0) {
      loadPreset("sale");
    } else {
      render();
    }
    registerServiceWorker();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
