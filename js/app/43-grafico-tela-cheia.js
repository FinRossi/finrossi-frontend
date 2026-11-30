// js/app/43-grafico-tela-cheia.js — "modo foco" dos gráficos (como no Power BI), pedido do Lucas em 30/11/2026.
// Cada gráfico (Chart.js dentro de .chart-wrap) ganha o botão ⤢ no canto; no computador, clique duplo no
// gráfico também abre. Abre uma cópia do gráfico em tela cheia, com os mesmos dados, o mesmo título e o
// mesmo resumo do cartão. Fecha no ✕, no Esc ou no botão Voltar do celular. O gráfico original não muda.
(function(){
  const ICONE_ABRIR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>';
  let aberto = null;   // { overlay, chart }

  // Copia a configuração (objetos e listas novos; funções, cores e gradientes iguais) para o original não mudar
  function copiar(v){
    if(Array.isArray(v)) return v.map(copiar);
    if(v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype){
      const o = {}; for(const k in v) o[k] = copiar(v[k]); return o;
    }
    return v;
  }

  // Título e resumo do cartão onde o gráfico está (ex.: "Evolução do patrimônio" + "R$ 48.320,00")
  function infoDoCartao(canvas){
    const card = canvas.closest('.card') || canvas.parentElement;
    const tit = card.querySelector('.fr-card-tit, h3, .ced-titulo-card');
    const sub = card.querySelector('#dash-evo-total, .fr-card-sub');
    const legenda = card.querySelector('#cat-legend');
    return {
      titulo: tit ? tit.textContent.trim() : '',
      sub: sub && sub.textContent.trim() ? sub.textContent.trim() : '',
      legenda: legenda && legenda.innerHTML.trim() ? legenda.innerHTML : '',
      doDash: !!canvas.closest('#sec-dashboard'),
    };
  }

  function abrirGraficoTelaCheia(canvas){
    const orig = window.Chart && Chart.getChart(canvas);
    if(!orig || aberto) return;
    const info = infoDoCartao(canvas);
    const ov = document.createElement('div');
    ov.className = 'gtc-overlay';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    if(info.doDash) ov.setAttribute('data-moeda-dash', '');   // eixo na moeda que o Dashboard está mostrando (05c)
    ov.innerHTML = `
      <div class="gtc-topo">
        <div class="gtc-tits"><div class="gtc-tit"></div>${info.sub ? '<div class="gtc-sub"></div>' : ''}</div>
        <button type="button" class="gtc-fechar" aria-label="Fechar" title="Fechar">✕</button>
      </div>
      <div class="gtc-corpo${info.legenda ? ' com-legenda' : ''}">
        <div class="gtc-grafico"><canvas></canvas></div>
        ${info.legenda ? '<div class="gtc-legenda"></div>' : ''}
      </div>`;
    ov.querySelector('.gtc-tit').textContent = info.titulo;
    if(info.sub) ov.querySelector('.gtc-sub').textContent = info.sub;
    if(info.legenda){ const l = ov.querySelector('.gtc-legenda'); l.innerHTML = info.legenda; l.querySelectorAll('[onclick]').forEach(e => e.removeAttribute('onclick')); }
    document.body.appendChild(ov);
    document.documentElement.classList.add('gtc-aberto');

    const cfg = {
      type: orig.config.type,
      data: { labels: [...(orig.data.labels || [])], datasets: orig.data.datasets.map(d => ({ ...d, data: [...d.data] })) },
      options: Object.assign(copiar(orig.config.options || {}), { responsive: true, maintainAspectRatio: false, animation: { duration: 500 } }),
      plugins: orig.config.plugins || [],
    };
    const chart = new Chart(ov.querySelector('canvas'), cfg);
    // Fatias que a pessoa tirou do gráfico de categorias continuam fora
    if(cfg.type === 'doughnut' || cfg.type === 'pie'){
      (cfg.data.labels || []).forEach((_, i) => { if(!orig.getDataVisibility(i)) chart.toggleDataVisibility(i); });
      chart.update('none');
    }
    aberto = { overlay: ov, chart };
    ov.querySelector('.gtc-fechar').onclick = () => fechar();
    ov.querySelector('.gtc-fechar').focus();
    // Botão Voltar do celular fecha a tela cheia (em vez de sair da tela)
    try{ history.pushState({ gtc: 1 }, ''); }catch(e){}
  }

  function fechar(deHistorico){
    if(!aberto) return;
    try{ aberto.chart.destroy(); }catch(e){}
    aberto.overlay.remove(); aberto = null;
    document.documentElement.classList.remove('gtc-aberto');
    if(!deHistorico){ try{ if(history.state && history.state.gtc) history.back(); }catch(e){} }
  }
  window.abrirGraficoTelaCheia = abrirGraficoTelaCheia;
  window.fecharGraficoTelaCheia = () => fechar();
  window.addEventListener('popstate', () => { if(aberto) fechar(true); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && aberto) fechar(); });

  // Põe o botão ⤢ na pontinha do canto superior direito do cartão de cada gráfico (os que aparecem depois
  // também: telas dos planos, redesenhos). Sem cartão em volta, fica no canto do próprio gráfico.
  function marcar(){
    document.querySelectorAll('.chart-wrap > canvas').forEach(cv => {
      if(cv._gtcBtn) return;
      const host = cv.closest('.card') || cv.parentElement;
      if(!cv._gtcDbl){ cv._gtcDbl = true; cv.addEventListener('dblclick', () => abrirGraficoTelaCheia(cv)); }
      // O cartão já tem botão, mas o gráfico foi trocado (redesenho): o botão passa a abrir o novo
      const antigo = host.querySelector(':scope > .gtc-btn');
      if(antigo){ if(!(antigo._cv && antigo._cv.isConnected)){ antigo._cv = cv; cv._gtcBtn = antigo; } return; }
      host.classList.add('gtc-card');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'gtc-btn'; b.innerHTML = ICONE_ABRIR;
      b.setAttribute('aria-label', 'Ver em tela cheia'); b.title = 'Ver em tela cheia';
      b.onclick = e => { e.stopPropagation(); abrirGraficoTelaCheia(b._cv); };
      b._cv = cv; cv._gtcBtn = b;
      host.appendChild(b);
    });
    // Botão só onde há gráfico desenhado (ex.: categorias sem despesas no mês não têm gráfico)
    document.querySelectorAll('.gtc-btn').forEach(b => {
      const cv = b._cv;
      b.hidden = !(cv && window.Chart && Chart.getChart(cv) && cv.style.display !== 'none');
    });
  }
  let pendente = 0;
  const agendar = () => { if(!pendente) pendente = setTimeout(() => { pendente = 0; marcar(); }, 120); };
  const iniciar = () => { marcar(); new MutationObserver(agendar).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] }); };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
