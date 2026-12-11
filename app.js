
(async () => {
  "use strict";

  const steps = [
    "Recebido / Na Fila",
    "Em Análise / Diagnóstico",
    "Aguardando Aprovação",
    "Em Manutenção / Reparo",
    "Testes Finais",
    "Pronto para Retirada",
    "Equipamento Entregue"
  ];

  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(window.location.search);
  const requestedId = normalize(params.get("id"));

  $("year").textContent = new Date().getFullYear();

  function normalize(value) {
    return String(value || "")
      .trim()
      .replace(/\s+/g, "")
      .toUpperCase();
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function detail(label, value, normal = false) {
    return `<div>
      <div class="detail-label">${label}</div>
      <div class="detail-value ${normal ? "normal" : ""}">
        ${escapeHtml(value || "—")}
      </div>
    </div>`;
  }

  if (!requestedId) {
    $("search-view").hidden = false;

    $("search-form").addEventListener("submit", event => {
      event.preventDefault();
      const id = normalize($("os-code").value);

      if (id) {
        window.location.href = `?id=${encodeURIComponent(id)}`;
      }
    });

    return;
  }

  try {
    // Carrega a base atualizada, evitando cache do navegador.
    const response = await fetch(
      `dados.js?v=${Date.now()}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("Não foi possível carregar dados.js.");
    }

    const script = await response.text();

    // Executa somente o arquivo de dados esperado.
    const dataScript = document.createElement("script");
    dataScript.textContent = script;
    document.head.appendChild(dataScript);
    dataScript.remove();

    const records = Array.isArray(window.OS_DATA)
      ? window.OS_DATA
      : [];

    const matches = records.filter(item =>
      normalize(item.id) === requestedId
    );

    if (matches.length === 0) {
      $("not-found").hidden = false;
      return;
    }

    if (matches.length > 1) {
      throw new Error("Código de OS duplicado em dados.js.");
    }

    const os = matches[0];

    $("result-view").hidden = false;

    const status = Math.min(
      7,
      Math.max(1, Number(os.statusAtual) || 1)
    );

    const statusClass =
      status === 3 ? "wait" :
      status === 7 ? "neutral" :
      status === 6 ? "" : "neutral";

    const history = Array.isArray(os.historico)
      ? [...os.historico].reverse()
      : [];

    const phone = String(os.whatsappTecnico || "")
      .replace(/\D/g, "");

    const message = encodeURIComponent(
      `Olá! Gostaria de falar sobre a OS ${os.id}.`
    );

    const whatsappUrl = phone
      ? `https://wa.me/${phone}?text=${message}`
      : "";

    const timeline = steps.map((name, index) => {
      const number = index + 1;
      const state =
        number < status ? "done" :
        number === status ? "current" : "";

      const symbol = number < status ? "✓" : number;

      return `
        <div class="step ${state}">
          <div class="step-dot">${symbol}</div>
          <div class="step-name">${name}</div>
        </div>`;
    }).join("");

    const historyHtml = history.length
      ? history.map(entry => `
          <li>
            <div class="history-date">
              ${escapeHtml(entry.data)}
            </div>
            <div class="history-text">
              ${escapeHtml(entry.texto)}
            </div>
          </li>`).join("")
      : `<li><div class="history-text">
          Nenhuma atualização técnica publicada.
        </div></li>`;

    $("os-content").innerHTML = `
      <section class="os-hero">
        <div>
          <div class="os-id">${escapeHtml(os.id)}</div>
          <h2>${escapeHtml(os.equipamento || "Equipamento")}</h2>
          <div class="muted" style="color:#cbd5e1;font-size:12px">
            Cliente: ${escapeHtml(os.cliente || "—")}
          </div>
        </div>
        <span class="status-pill ${statusClass}">
          ${escapeHtml(steps[status - 1])}
        </span>
      </section>

      <section class="card">
        <div class="section-title">
          <span class="section-icon">↗</span>
          <h2>Etapas da manutenção</h2>
        </div>
        <div class="timeline-line">
          <div class="timeline-progress"
            style="width:${((status - 1) / 6) * 100}%">
          </div>
        </div>
        <div class="timeline">${timeline}</div>
      </section>

      <section class="card">
        <div class="section-title">
          <span class="section-icon">▤</span>
          <h2>Detalhes da ordem de serviço</h2>
        </div>
        <div class="details-grid">
          ${detail("Cliente", os.cliente)}
          ${detail("Equipamento", os.equipamento)}
          ${detail("Data de entrada", os.dataEntrada)}
          ${detail("Previsão de entrega", os.previsao)}
          ${detail("Defeito relatado", os.defeitoRelatado, true)}
          ${detail("Laudo / observações técnicas", os.laudo, true)}
        </div>
      </section>

      <section class="card">
        <div class="section-title">
          <span class="section-icon">◷</span>
          <h2>Histórico de atualizações</h2>
        </div>
        <ul class="history">${historyHtml}</ul>
      </section>

      <section class="card">
        <div class="section-title">
          <span class="section-icon">R$</span>
          <h2>Orçamento / Valor</h2>
        </div>
        <div class="price-box">
          <div class="detail-label">Valor informado</div>
          <div class="detail-value">
            ${escapeHtml(os.valor || "Em orçamento")}
          </div>
        </div>

        ${whatsappUrl ? `
          <div class="contact-row">
            <a class="btn btn-green"
              href="${whatsappUrl}"
              target="_blank"
              rel="noopener">
              Falar com o Técnico no WhatsApp ↗
            </a>
          </div>` : ""}
      </section>

      <div class="security-note">
        <span class="lock">▣</span>
        <span>
          <strong>Privacidade do acompanhamento</strong><br>
          Este endereço é exclusivo para consulta desta OS.
        </span>
      </div>`;

  } catch (error) {
    console.error(error);
    $("not-found").hidden = false;
    $("not-found").querySelector("h1").textContent =
      "Erro ao carregar a OS";
    $("not-found").querySelector("p").textContent =
      "Não foi possível carregar os dados. Atualize a página ou tente novamente mais tarde.";
  }

})();
