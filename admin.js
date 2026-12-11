(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  $("year").textContent = new Date().getFullYear();
  const statusNames = ["Recebido / Na Fila","Em Análise / Diagnóstico","Aguardando Aprovação","Em Manutenção / Reparo","Testes Finais","Pronto para Retirada"];

  $("os-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(["id","cliente","equipamento","dataEntrada","previsao","defeitoRelatado","statusAtual","laudo","valor","historicoTexto","whatsappTecnico"].map(key => [key, $(key).value.trim()]));
    const nextId = nextCode();
    data.id = data.id ? data.id.toUpperCase() : nextId;
    if (!/^OS-[A-Z0-9-]+$/.test(data.id)) {
      alert("Use um código no formato OS-001.");
      return;
    }
    const date = new Date();
    const stamp = `${String(date.getDate()).padStart(2,"0")}/${String(date.getMonth()+1).padStart(2,"0")}/${date.getFullYear()} ${String(date.getHours()).padStart(2,"0")}:${String(date.getMinutes()).padStart(2,"0")}`;
    const record = {
      id: data.id,
      cliente: data.cliente,
      equipamento: data.equipamento,
      dataEntrada: data.dataEntrada || `${String(date.getDate()).padStart(2,"0")}/${String(date.getMonth()+1).padStart(2,"0")}/${date.getFullYear()}`,
      previsao: data.previsao || "A definir",
      defeitoRelatado: data.defeitoRelatado,
      statusAtual: Number(data.statusAtual),
      laudo: data.laudo || "",
      historico: data.historicoTexto ? [{data:stamp,texto:data.historicoTexto}] : [],
      valor: data.valor || "Em orçamento",
      whatsappTecnico: data.whatsappTecnico.replace(/\D/g,"")
    };
    const code = JSON.stringify(record, null, 2);
    const url = `${window.location.origin}${window.location.pathname.replace(/admin\.html$/,"")}?id=${encodeURIComponent(record.id)}`;
    const message = `Olá, ${record.cliente}! Sua Ordem de Serviço ${record.id} foi registrada na Santory Tecnologia.\n\nEquipamento: ${record.equipamento}\nStatus: ${statusNames[record.statusAtual-1]}\nAcompanhe por este link: ${url}\n\nSantory Tecnologia`;
    $("code-output").value = code;
    $("link-output").value = url;
    $("message-output").value = message;
    $("output").hidden = false;
    $("output").scrollIntoView({behavior:"smooth",block:"start"});
  });

  function nextCode() {
    const records = Array.isArray(window.OS_DATA) ? window.OS_DATA : [];
    const max = records.reduce((highest, item) => {
      const match = String(item.id || "").match(/^OS-(\d+)$/i);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    return `OS-${String(max+1).padStart(3,"0")}`;
  }
  async function copy(id, buttonId) {
    const area = $(id);
    try {
      await navigator.clipboard.writeText(area.value);
    } catch (_) {
      area.select();
      document.execCommand("copy");
    }
    const button = $(buttonId);
    const old = button.textContent;
    button.textContent = "Copiado!";
    setTimeout(() => button.textContent = old, 1600);
  }
  $("copy-code").addEventListener("click", () => copy("code-output","copy-code"));
  $("copy-link").addEventListener("click", () => copy("link-output","copy-link"));
  $("copy-message").addEventListener("click", () => copy("message-output","copy-message"));
})();