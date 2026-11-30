// js/i18n-en.js — inglês (Austrália). Baixado só quando o idioma é inglês (js/i18n.js).
// ─── Como funciona ───────────────────────────────────────────────────────────
// O app e a landing continuam escritos em português. Este arquivo troca, na tela, cada texto que
// tem tradução no dicionário (comparação exata, sem tradutor automático): textos fixos, o que os
// scripts desenham depois (MutationObserver), alertas/confirmações, título da página e rótulos dos
// gráficos. Texto sem tradução continua em português — nada quebra. Valores digitados (input,
// textarea), scripts e trechos marcados com data-sem-traducao nunca são mexidos. Os valores salvos
// (categorias, tipos, planos) continuam em português no banco; só o que aparece é traduzido.
(function(){
  var D = window.I18N_EN = { textos: {}, padroes: [] };

  // ── Motor ──────────────────────────────────────────────────────────────────
  var norm = function(s){ return String(s).replace(/\s+/g, ' ').trim(); };
  var temLetra = /[A-Za-zÀ-ú]/;
  function traduzir(texto){
    var k = norm(texto);
    if(!k) return null;
    if(!temLetra.test(k)){
      // Número escrito à mão no formato brasileiro (ex.: telinha de exemplo da landing): 48.320,00 → 48,320.00.
      // Os valores do app já saem no formato do idioma (fmtMoeda) e não caem aqui.
      var nb = k.match(/^([+−-]?\s?)(\d{1,3}(?:\.\d{3})*),(\d{2})$/);
      return nb ? nb[1] + nb[2].replace(/\./g, ',') + '.' + nb[3] : null;
    }
    if(Object.prototype.hasOwnProperty.call(D.textos, k)) return D.textos[k];
    for(var i = 0; i < D.padroes.length; i++){
      var p = D.padroes[i];
      if(p[0].test(k)) return k.replace(p[0], p[1]);
    }
    return null;
  }
  window.t = function(texto){ var r = traduzir(texto); return r == null ? texto : r; };
  function traduzLinhas(txt){ return String(txt).split('\n').map(function(l){ var r = traduzir(l); return r == null ? l : r; }).join('\n'); }

  // Campos (input/textarea): traduz a dica (placeholder/title), nunca o valor digitado
  var PULA_TAG = { SCRIPT:1, STYLE:1, NOSCRIPT:1, CODE:1, PRE:1 };
  var ATRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function podeElemento(el){
    return !(PULA_TAG[el.tagName] || (el.hasAttribute && (el.hasAttribute('data-sem-traducao') || el.getAttribute('contenteditable') === 'true')));
  }
  function traduzNoTexto(n){
    var p = n.parentElement;
    if(!p || p.tagName === 'TEXTAREA' || !podeElemento(p) || p.closest('[data-sem-traducao]')) return;
    var v = n.nodeValue, r = traduzir(v);
    if(r != null && r !== norm(v)){
      var ini = v.match(/^\s*/)[0], fim = v.match(/\s*$/)[0];
      n.nodeValue = ini + r + fim;
    }
  }
  function traduzAtributos(el){
    for(var i = 0; i < ATRS.length; i++){
      var v = el.getAttribute(ATRS[i]);
      if(v){ var r = traduzir(v); if(r != null && r !== norm(v)) el.setAttribute(ATRS[i], r); }
    }
    if(el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value){
      var rv = traduzir(el.value); if(rv != null) el.value = rv;
    }
  }
  function percorrer(raiz){
    if(!raiz) return;
    if(raiz.nodeType === 3){ traduzNoTexto(raiz); return; }
    if(raiz.nodeType !== 1 || !podeElemento(raiz) || raiz.closest('[data-sem-traducao]')) return;
    traduzAtributos(raiz);
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function(n){ return (n.nodeType === 1 && !podeElemento(n)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    var n;
    while((n = w.nextNode())){ if(n.nodeType === 3) traduzNoTexto(n); else traduzAtributos(n); }
  }

  // Gráficos (Chart.js desenham no canvas): traduz rótulos e nomes das séries antes de desenhar
  function registrarGraficos(){
    if(!window.Chart || window.Chart._i18nOk) return !!window.Chart;
    window.Chart._i18nOk = true;
    window.Chart.register({ id: 'i18nRotulos', beforeUpdate: function(c){
      if(c.data && Array.isArray(c.data.labels)) c.data.labels = c.data.labels.map(function(l){ return typeof l === 'string' ? window.t(l) : l; });
      (c.data && c.data.datasets || []).forEach(function(d){ if(typeof d.label === 'string') d.label = window.t(d.label); });
    }});
    return true;
  }

  window.iniciarTraducao = function(){
    if(window._traducaoAtiva) return;
    window._traducaoAtiva = true;
    // Alertas e confirmações
    var a = window.alert, c = window.confirm, p = window.prompt;
    window.alert = function(m){ return a.call(window, traduzLinhas(m)); };
    window.confirm = function(m){ return c.call(window, traduzLinhas(m)); };
    window.prompt = function(m, v){ return p.call(window, traduzLinhas(m), v); };
    var comecar = function(){
      if(document.title){ var tt = traduzir(document.title); if(tt) document.title = tt; }
      percorrer(document.body);
      document.documentElement.classList.remove('i18n-espera');
      new MutationObserver(function(muts){
        for(var i = 0; i < muts.length; i++){
          var m = muts[i];
          if(m.type === 'characterData') traduzNoTexto(m.target);
          else if(m.type === 'attributes') { if(m.target.nodeType === 1 && podeElemento(m.target)) traduzAtributos(m.target); }
          else for(var j = 0; j < m.addedNodes.length; j++) percorrer(m.addedNodes[j]);
        }
      }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRS });
      if(!registrarGraficos()){ var tentativas = 0, int = setInterval(function(){ if(registrarGraficos() || ++tentativas > 40) clearInterval(int); }, 250); }
    };
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', comecar); else comecar();
  };

  // ── Dicionário ─────────────────────────────────────────────────────────────
  // Textos: português exatamente como aparece na tela (espaços normalizados) → inglês australiano.
  // Padrões: textos com números ou valores ([expressão, substituição]).
  window.I18N_EN_ADD = function(textos, padroes){
    for(var k in textos) if(Object.prototype.hasOwnProperty.call(textos, k)) D.textos[norm(k)] = textos[k];
    (padroes || []).forEach(function(p){ D.padroes.push(p); });
  };
})();

// ═══ App — menus, botões e telas ═══════════════════════════════════════════
I18N_EN_ADD({
  // Menu e navegação
  'Dashboard': 'Dashboard', 'Início': 'Home', 'Lançar': 'Add', 'Lançamentos': 'Transactions', 'Investimentos': 'Investments',
  'Histórico': 'History', 'Metas': 'Goals', 'Objetivos': 'Tasks', 'Renda Passiva': 'Passive income', 'Score de Saúde': 'Health score',
  'Score': 'Score', 'Relatórios': 'Reports', 'Notas': 'Notes', 'Assinaturas': 'Subscriptions', 'Recorrentes': 'Recurring',
  'Contas Recorrentes': 'Recurring bills', 'Calendário': 'Calendar', 'Calendário Financeiro': 'Financial calendar', 'Calendário financeiro': 'Financial calendar',
  'Cartões': 'Cards', 'Cartões de Crédito': 'Credit cards', 'Cartões de crédito': 'Credit cards', 'Manual': 'Guide', 'Manual de uso': 'User guide',
  'Minha Assinatura': 'My subscription', 'Minha conta': 'My account', 'Minha área': 'My space', 'Minhas finanças': 'My finances', 'Pessoal': 'Personal',
  'Menu': 'Menu', 'Controles': 'Tools', 'Mais': 'More', 'Aplicativo': 'App', 'Configurações': 'Settings', 'Sair': 'Log out', 'Sair da conta': 'Log out',
  'Perfil': 'Profile', 'Painel pessoal': 'Personal dashboard', 'Conta': 'Account', 'Sua conta': 'Your account', 'Faturas e gastos': 'Bills and spending',
  'Netflix, Spotify...': 'Netflix, Spotify...', 'Aluguel, luz, água...': 'Rent, power, water...', 'Próximos vencimentos e pagamentos': 'Upcoming due dates and payments',
  'Anotações financeiras': 'Financial notes', 'Aprenda a usar o FinRossi': 'Learn how to use FinRossi', 'Como usar o FinRossi': 'How to use FinRossi',
  'Itens do Menu lateral': 'Side menu items', 'Barra de atalhos': 'Shortcut bar',
  // Ações
  'Salvar': 'Save', 'Salvar alterações': 'Save changes', 'Cancelar': 'Cancel', 'Fechar': 'Close', 'Confirmar': 'Confirm', 'Remover': 'Remove',
  'Limpar': 'Clear', 'Limpar tudo': 'Clear all', 'editar': 'edit', 'Excluir': 'Delete', '+ Adicionar': '+ Add', 'Cadastrar': 'Add',
  'Entrar': 'Log in', 'Voltar': 'Back', 'Dispensar': 'Dismiss', 'Fazer agora': 'Do it now', 'Minimizar': 'Minimise', 'Compartilhar': 'Share',
  'Instalar': 'Install', 'Agora não': 'Not now', 'Baixar PDF': 'Download PDF', 'Exportar Excel': 'Export to Excel', 'Assinar': 'Subscribe',
  'Ativar notificações': 'Turn on notifications', '+ Nova': '+ New', '+ Novo': '+ New', '+ Nova meta': '+ New goal', '"+ Nova meta"': '"+ New goal"',
  '+ Nova nota': '+ New note', '+ Nova assinatura': '+ New subscription', '+ Nova conta': '+ New bill', '+ Novo cartão': '+ New card',
  '+ Cadastrar cartão': '+ Add card', '+ Novo objetivo': '+ New task', '+ Registrar pagamento': '+ Record payment', 'Salvar cor': 'Save colour',
  'Salvar nota': 'Save note', 'Salvar preferências': 'Save preferences', '"Gerar lançamentos"': '"Create transactions"', '"atualizar saldo"': '"update balance"',
  // Dashboard
  'Bom dia': 'Good morning', 'Boa tarde': 'Good afternoon', 'Boa noite': 'Good evening',
  'Patrimônio líquido': 'Net worth', 'Receitas': 'Income', 'Despesas': 'Expenses', 'Saldo disponível': 'Available balance', 'Saldo': 'Balance',
  'Evolução do patrimônio': 'Net worth over time', 'Gastos por categoria': 'Spending by category', 'Receitas e despesas': 'Income and expenses',
  'Receitas e Despesas': 'Income and expenses', 'Todos os meses': 'All months', 'atual': 'current', 'sem mudança': 'no change',
  'sem mudança no mês': 'no change this month', 'subiu no mês': 'up this month', 'caiu no mês': 'down this month', 'este mês': 'this month',
  'Personalizar dashboard': 'Customise dashboard', 'Primeiros passos': 'Getting started', 'Registre sua primeira receita': 'Record your first income',
  'Salário, freela ou qualquer entrada.': 'Salary, freelance work or any money coming in.', 'Registre sua primeira despesa': 'Record your first expense',
  'Mercado, aluguel, transporte…': 'Groceries, rent, transport…', 'Crie uma meta': 'Create a goal',
  'Defina quanto quer juntar, como a reserva de emergência.': 'Set how much you want to save, like an emergency fund.',
  'Vencimentos próximos': 'Upcoming due dates', 'Próximos vencimentos': 'Upcoming due dates', 'Vence hoje': 'Due today', 'Vence amanhã': 'Due tomorrow',
  'parcelas em andamento': 'instalments in progress', 'Local': 'Local', 'Modo local': 'Offline mode',
  'Valores em reais. Toque num mês para ver o dashboard dele.': 'Tap a month to see its dashboard.', 'Cards do Dashboard': 'Dashboard cards',
  'Sem despesas este mês': 'No expenses this month', 'O que os números dizem': 'What the numbers say', 'Insights': 'Insights',
  'Desafios': 'Challenges', 'Projeções': 'Projections', 'Ver todos os cartões': 'See all cards', 'Patrimônio necessário': 'Wealth needed',
  'Total investido': 'Total invested', 'Escolha quais informações aparecem na sua tela inicial.': 'Choose what shows on your home screen.',
  'Comparativo': 'Comparison', 'comparativo': 'comparison', 'Despesa:': 'Expense:', 'Receita:': 'Income:', 'Investimento:': 'Investment:',
  'mais escolhido': 'most popular', 'por mês': 'per month', 'estimado': 'estimated', 'pausadas': 'paused', 'pendente': 'pending', 'lançada': 'added',
  // Lançamentos
  'Receita': 'Income', 'Despesa': 'Expense', 'Investimento': 'Investment', 'Nova receita': 'New income', 'Nova despesa': 'New expense',
  'Novo investimento': 'New investment', 'Adicionar receita': 'Add income', 'Adicionar despesa': 'Add expense', 'Adicionar investimento': 'Add investment',
  'Descrição': 'Description', 'Valor (R$)': 'Amount', 'Valor total (R$)': 'Total amount', 'valor total': 'total amount', 'Data': 'Date',
  'Categoria': 'Category', 'Observação': 'Note', 'Opcional': 'Optional', '(opcional)': '(optional)', 'Anexo (opcional)': 'Attachment (optional)',
  'Tipo de lançamento': 'Transaction type', 'Método de pagamento': 'Payment method', 'Método de recebimento': 'Received by',
  'Forma de pagamento': 'Payment method', 'Dinheiro': 'Cash', 'Débito': 'Debit', 'Crédito': 'Credit', 'Pix': 'PayID',
  'Transferência': 'Bank transfer', 'Boleto': 'BPAY', 'Depósito': 'Deposit', 'Cartão': 'Card', 'Cartão de crédito': 'Credit card', 'Cartão de débito': 'Debit card',
  // Cadastro: idioma | Lançamentos em outras moedas (saldos separados)
  'Idioma do app': 'App language', 'Moeda': 'Currency', 'Moeda do saldo': 'Balance currency', 'Fica no saldo em': 'Goes into your', ', separado do saldo da conta.': ' balance, kept separate from your main balance.',
  'Saldos em outras moedas': 'Balances in other currencies', 'Saldo em': 'Balance in', 'No mês': 'This month', 'Outras moedas': 'Other currencies', 'Desfazer alterações': 'Undo changes', 'Volta o dashboard para como estava antes de personalizar': 'Puts the dashboard back the way it was before you customised it', 'Nada para desfazer ainda': 'Nothing to undo yet', 'Data 1ª parcela': 'First instalment date',
  'Selecione o cartão usado': 'Choose the card used', 'Parcelado': 'In instalments', 'À vista': 'Paid in full', 'Nº de parcelas': 'Number of instalments',
  'nº de parcelas': 'number of instalments', 'Cada parcela:': 'Each instalment:', 'Tirar foto': 'Take photo', 'Escolher da galeria': 'Choose from gallery',
  'Galeria': 'Gallery', 'Fotografe a nota fiscal ou o comprovante. O app lê e preenche para você conferir.': 'Take a photo of the receipt. The app reads it and fills in the details for you to check.',
  'Foto anexada': 'Photo attached', 'Depois de adicionar, o anexo não pode ser trocado nem removido.': 'Once added, the attachment can’t be changed or removed.',
  'Editar lançamento': 'Edit transaction', 'Banco / Plataforma': 'Bank / platform', 'Rentabilidade': 'Return', 'Tipo': 'Type',
  'Ex: Aluguel, Energia...': 'e.g. Rent, Electricity...', 'Aluguel, Farmácia...': 'Rent, Pharmacy...', 'Salário, Freelance...': 'Salary, Freelance...',
  'Nubank, Inter...': 'Bank, platform...', 'Gerenciar categorias': 'Manage categories', 'Lance as despesas': 'Add your expenses',
  // Categorias e tipos (os valores salvos continuam em português)
  'Moradia': 'Housing', 'Alimentação': 'Food', 'Saúde': 'Health', 'Transporte': 'Transport', 'Educação': 'Education', 'Lazer': 'Leisure',
  'Parcela': 'Instalment', 'Serviços': 'Services', 'Outros': 'Other', 'Outro': 'Other', 'Outra': 'Other', 'Salário': 'Salary',
  'Freelance': 'Freelance', 'Aluguel recebido': 'Rent received', 'Dividendos': 'Dividends', 'Venda': 'Sale', 'Reserva de emergência': 'Emergency fund',
  'Todas as categorias': 'All categories', 'Categorias de Despesa': 'Expense categories', 'Categorias personalizadas': 'Custom categories',
  'Nova categoria...': 'New category...', 'Personalize as categorias do seu perfil. As padrão não podem ser removidas.': 'Customise the categories in your profile. Default ones can’t be removed.',
  'Crie categorias próprias de despesa e receita. Ficam salvas no seu perfil.': 'Create your own expense and income categories. They’re saved to your profile.',
  'Padrão': 'Default', 'padrão': 'default', 'inativa': 'inactive', 'Streaming': 'Streaming', 'Música': 'Music', 'Compras e entregas': 'Shopping and delivery',
  'Apps e software': 'Apps and software', 'Nuvem e armazenamento': 'Cloud storage', 'Jogos': 'Games', 'Saúde e academia': 'Health and fitness',
  'Leitura e notícias': 'Reading and news', 'Telefone e internet': 'Phone and internet', 'Geral': 'General', 'Financeiro': 'Finance', 'Reunião': 'Meeting',
  'Ideia': 'Idea', 'Importante': 'Important', 'Tarefa': 'Task', 'Conta a pagar': 'Bill to pay',
  // Histórico
  'Todos os lançamentos': 'All transactions', 'Todos os tipos': 'All types', 'Todos': 'All', 'Mês': 'Month', 'Período': 'Period',
  'Nenhum lançamento encontrado. Ajuste os filtros ou registre um lançamento.': 'No transactions found. Adjust the filters or add a transaction.',
  'Nenhum lançamento neste período': 'No transactions in this period', 'Nenhum registro ainda': 'Nothing recorded yet',
  // Investimentos
  'Acompanhe sua carteira de investimentos.': 'Track your investment portfolio.', 'Carteira e posições ativas': 'Portfolio and active holdings',
  'Posições': 'Holdings', 'Distribuição': 'Allocation', 'Nenhum investimento ainda': 'No investments yet', 'Nenhum investimento cadastrado': 'No investments added',
  'Renda fixa': 'Fixed income', 'Renda variável': 'Shares and growth assets', 'Renda Fixa — CDB': 'Fixed income — Term deposit',
  'Renda Fixa — CDI': 'Fixed income — Cash account', 'Renda Fixa — LCI/LCA': 'Fixed income — Bonds', 'Renda Fixa — Poupança': 'Savings account',
  'Renda Fixa — Tesouro Direto': 'Government bonds', 'Renda Variável — Ações': 'Shares', 'Renda Variável — FII': 'Property trusts (REITs)',
  'Criptomoedas': 'Crypto', 'Total já investido (R$)': 'Total already invested', 'Já investido (R$)': 'Already invested',
  // Metas e objetivos
  'Nova meta': 'New goal', 'Nenhuma meta ainda': 'No goals yet', 'Valor alvo (R$)': 'Target amount', 'Data limite': 'Deadline',
  'Aporte mensal (R$)': 'Monthly contribution', 'Simulação de aportes': 'Contribution simulator', 'simulação de aportes': 'contribution simulator',
  'Prazo estimado com aportes mensais': 'Estimated time with monthly contributions', 'Usar o total da minha carteira': 'Use my total portfolio',
  'Crie uma meta para ver em quanto tempo chega lá.': 'Create a goal to see how long it will take to get there.',
  'Defina um valor para juntar, como a reserva de emergência ou uma viagem, e acompanhe quanto falta.': 'Set an amount to save, like an emergency fund or a trip, and see how much is left.',
  'Quanto falta para cada objetivo de dinheiro': 'How much is left for each savings goal', 'Metas e objetivos': 'Goals and tasks',
  'Novo objetivo': 'New task', 'Descreva o objetivo...': 'Describe the task...', 'Prioridade': 'Priority', 'prioridade': 'priority',
  'Alta': 'High', 'Média': 'Medium', 'Baixa': 'Low', 'Hoje': 'Today', 'Esta semana': 'This week', 'Este mês': 'This month',
  'Concluídos — Hoje': 'Done — Today', 'Concluídos — Semana': 'Done — Week', 'Concluídos — Mês': 'Done — Month',
  'Pendentes — Hoje': 'Pending — Today', 'Pendentes — Semana': 'Pending — Week', 'Pendentes — Mês': 'Pending — Month',
  'Defina objetivos financeiros e acompanhe o progresso.': 'Set financial tasks and track your progress.',
  'Organize suas tarefas financeiras por período.': 'Organise your financial tasks by period.', 'Tarefas do dia, da semana e do mês': 'Tasks for the day, week and month',
  'Nada por aqui. Toque em "+ Novo objetivo" para incluir.': 'Nothing here yet. Tap "+ New task" to add one.',
  'A simulação mostra o prazo com o seu aporte mensal atual': 'The simulator shows the time frame with your current monthly contribution',
  // Renda passiva
  'Quanto preciso investir para viver de renda?': 'How much do I need to invest to live off passive income?', 'Renda desejada': 'Target income',
  'Nova renda desejada': 'New target income', 'Salvar renda': 'Save income', 'Rendas que você quer alcançar': 'Income targets',
  'Salve a renda mensal que é o seu objetivo. O app calcula o patrimônio que cada uma exige e quanto você já tem.': 'Save the monthly income you’re aiming for. The app works out the wealth each one needs and how much you already have.',
  'CDI mensal (%)': 'Monthly interest rate (%)', 'IR sobre rendimento (%)': 'Tax on returns (%)', 'Taxa CDI atual (%/mês)': 'Current interest rate (%/month)',
  'Taxa personalizada (%/mês)': 'Custom rate (%/month)', 'Parâmetros': 'Settings', 'Calculadora de renda passiva': 'Passive income calculator',
  'Comparando os dois cenários de taxa lado a lado': 'Comparing both rate scenarios side by side', 'Compare dois cenários de taxa lado a lado': 'Compare two rate scenarios side by side',
  'taxa mensal': 'monthly rate', 'ao mês)': 'a month)', 'Calcule quanto precisa investir para viver de renda. (Disponível no perfil Pessoal)': 'Work out how much you need to invest to live off passive income. (Available in the Personal profile)',
  'Renda mensal, ex.: 8.000': 'Monthly income, e.g. 8,000', 'Renda mensal, ex.: 8.000,00': 'Monthly income, e.g. 8,000.00',
  // Score / Patrimônio / Relatórios
  'Saúde do patrimônio': 'Wealth health', 'Saúde do seu patrimônio': 'Your wealth health',
  'Registre suas receitas e despesas do mês pra começar a calcular a saúde do seu patrimônio.': 'Record this month’s income and expenses to start measuring your wealth health.',
  'Score, insights, desafios e projeções — um retrato de como está sua saúde financeira agora': 'Score, insights, challenges and projections — a snapshot of your financial health right now',
  'A análise da sua semana ou do seu mês, pronta para salvar em PDF': 'An analysis of your week or month, ready to save as PDF',
  'Tipo de relatório': 'Report type', 'Período do relatório': 'Report period', 'Semanal': 'Weekly', 'Mensal': 'Monthly', 'Relatório mensal': 'Monthly report',
  'Escolha outro período acima ou registre receitas e despesas para o relatório ter o que analisar.': 'Choose another period above, or record income and expenses so the report has something to analyse.',
  'dados suficientes': 'enough data',
  // Notas
  // Notas: concluída / pendente
  'Pendentes': 'To do', 'Concluídas': 'Done', 'Todas': 'All', 'Concluída': 'Done', 'Situação das notas': 'Note status',
  'Marcar como concluída': 'Mark as done', 'Reabrir nota': 'Reopen note', 'Nenhuma nota pendente': 'Nothing to do',
  'Tudo concluído por aqui. As notas resolvidas ficam em Concluídas.': 'All done here. Finished notes are under Done.',
  'Nenhuma nota concluída ainda': 'No finished notes yet', 'Quando resolver uma nota, toque no ✓ dela para marcar como concluída.': 'When you finish a note, tap its ✓ to mark it as done.',
  'Nova nota': 'New note', 'Editar nota': 'Edit note', 'Nenhuma nota ainda': 'No notes yet', 'Buscar notas...': 'Search notes...', 'Título': 'Title',
  'Conteúdo': 'Content', 'Cor': 'Colour', 'Escreva sua anotação aqui...': 'Write your note here...', 'Guarde ideias, combinados e lembretes.': 'Keep ideas, agreements and reminders.',
  'Anotações, ideias e lembretes': 'Notes, ideas and reminders', 'Um bloco de anotações integrado ao seu perfil.': 'A notepad built into your profile.',
  'Ex: Reunião com cliente, Ideia de negócio...': 'e.g. Client meeting, Business idea...',
  // Assinaturas
  'Nova assinatura': 'New subscription', 'Nenhuma assinatura cadastrada': 'No subscriptions added', 'Controle de serviços recorrentes': 'Recurring services',
  'Controle todos os serviços que você paga mensalmente.': 'Keep track of every service you pay for each month.', 'Total mensal': 'Monthly total',
  'Total anual': 'Yearly total', 'Pausadas': 'Paused', 'Total serviços': 'Services', 'Ativa': 'Active', 'Pausada': 'Paused', 'Gastos por tipo': 'Spending by type',
  'Assinaturas por dia de cobrança': 'Subscriptions by billing day', 'Dia de vencimento': 'Billing day', 'Personalizar os tipos de assinatura': 'Customise subscription types',
  'Ex: Netflix, Spotify...': 'e.g. Netflix, Spotify...', 'Tipos de assinatura': 'Subscription types', 'Novo tipo...': 'New type...',
  'Cadastre streaming, música, academia e outros serviços para ver quanto eles somam por mês.': 'Add streaming, music, gym and other services to see how much they cost each month.',
  'Cadastre Netflix, Spotify, academia, softwares — tudo em um lugar': 'Add Netflix, Spotify, the gym, software — all in one place',
  'Veja o total mensal e anual de assinaturas nos cards de métricas': 'See your monthly and yearly subscription totals in the summary cards',
  'Assinaturas em dólar australiano em breve': 'Subscriptions in Australian dollars coming soon', 'Entendi': 'Got it',
  'Estamos preparando o pagamento em A$. Enquanto isso, continue usando o FinRossi normalmente: avisaremos por e-mail assim que os planos estiverem disponíveis.': 'We’re getting payments in AUD ready. In the meantime, keep using FinRossi as normal — we’ll email you as soon as plans are available.',
  // Contas recorrentes e calendário
  'Nova conta recorrente': 'New recurring bill', 'Nenhuma conta recorrente': 'No recurring bills', 'Contas ativas': 'Active bills', 'Contas cadastradas': 'Bills added',
  'Cadastre contas fixas e gere os lançamentos automaticamente.': 'Add fixed bills and create the transactions automatically.',
  'Cadastre aluguel, energia, internet e outros gastos fixos. Depois, um toque lança todos nas despesas do mês.': 'Add rent, electricity, internet and other fixed costs. Then one tap adds them all to this month’s expenses.',
  'Cadastre aluguel, luz, água, internet uma única vez': 'Add rent, power, water and internet just once', 'Cadastre uma vez, lança todo mês automaticamente': 'Add once, recorded every month automatically',
  'Lançar contas do mês': 'Add this month’s bills', 'Gerar lançamentos de': 'Create transactions for', 'e assinaturas ativas': 'and active subscriptions',
  'Gera automaticamente todos os lançamentos de contas recorrentes': 'Automatically creates all transactions for recurring bills',
  'do mês atual que ainda não foram lançados.': 'for the current month that haven’t been added yet.', 'Vencimentos do mês': 'Due this month',
  'Visualize todos os seus vencimentos no calendário.': 'See all your due dates on the calendar.', 'Nada para pagar ou receber neste mês.': 'Nothing to pay or receive this month.',
  'Vencimento / Próx. cobrança': 'Due date / next charge', 'Vencida': 'Overdue', 'no mês atual': 'in the current month',
  'Seg': 'Mon', 'Ter': 'Tue', 'Qua': 'Wed', 'Qui': 'Thu', 'Sex': 'Fri', 'Sáb': 'Sat', 'Dom': 'Sun',
  // Cartões
  'Novo cartão': 'New card', 'Nenhum cartão cadastrado': 'No cards added', 'Nome do cartão': 'Card name', 'Banco': 'Bank', 'Bandeira': 'Card network',
  'Modelo': 'Design', 'Limite (R$)': 'Limit', 'Fechamento (dia)': 'Statement closes (day)', 'Vencimento (dia)': 'Due (day)', 'Ex: Nubank, Itaú Platinum...': 'e.g. CommBank, ANZ Platinum...',
  'Controle de faturas e gastos': 'Bills and spending', 'Acompanhe a fatura': 'Track your statement', 'Cadastre o cartão': 'Add your card',
  'Cadastre seus cartões para acompanhar a fatura, o limite disponível e as despesas feitas em cada um.': 'Add your cards to track the statement, available limit and spending on each one.',
  'Em Lançamentos, adicione uma despesa e selecione o cartão. Entra na fatura automaticamente.': 'In Transactions, add an expense and choose the card. It goes on the statement automatically.',
  'Veja fatura atual, limite disponível, gastos por categoria e alertas de limite.': 'See the current statement, available limit, spending by category and limit alerts.',
  'All Black': 'All Black', 'Carbono + brilho': 'Carbon + shine', 'Cor sólida premium': 'Premium solid colour', 'Preto fosco + friso': 'Matte black + trim',
  'Linhas finas': 'Fine lines', 'Personalizado': 'Custom',
  // Minha assinatura
  'Plano atual': 'Current plan', 'Plano': 'Plan', 'Plano e pagamentos': 'Plan and payments', 'Plano, pagamentos e status da conta': 'Plan, payments and account status',
  'Cliente desde': 'Customer since', 'Forma de acesso': 'Access type', 'O que o seu plano inclui': 'What your plan includes', 'Escolha seu plano': 'Choose your plan',
  'Assine aqui mesmo, na sua conta. Seus dados continuam todos com você.': 'Subscribe right here in your account. All your data stays with you.',
  'Seus dados ficam na sua conta. Ao mudar de plano, nada é apagado: o que não fizer parte do novo plano só fica bloqueado e volta a aparecer quando o recurso for liberado.': 'Your data stays in your account. Changing plans never deletes anything: features outside your new plan are just locked and come back when they’re unlocked.',
  'Ajuda e documentos': 'Help and documents', 'Enviar e-mail ao suporte': 'Email support', 'Termos de uso': 'Terms of use', 'Privacidade': 'Privacy',
  'Contrato': 'Subscription agreement', 'Período de teste': 'Free trial', 'Teste gratuito': 'Free trial', 'Gratuito': 'Free', 'Essencial': 'Essential',
  'Evolução': 'Growth', 'Patrimônio': 'Wealth', 'Atendimento prioritário': 'Priority support', 'Lançamentos ilimitados e investimentos.': 'Unlimited transactions and investments.',
  'Metas, cartões, contas fixas, calendário, renda passiva e lançar por foto.': 'Goals, cards, fixed bills, calendar, passive income and photo entry.',
  'Tudo do Evolução + relatórios, saúde do patrimônio e app personalizável.': 'Everything in Growth + reports, wealth health and a customisable app.',
  'Tudo do Evolução + saúde do patrimônio, relatórios em PDF e app personalizável.': 'Everything in Growth + wealth health, PDF reports and a customisable app.',
  'Tudo do Essencial + metas, objetivos, cartões, assinaturas, contas recorrentes, calendário, notas, calculadora de renda passiva e lançar por foto.': 'Everything in Essential + goals, tasks, cards, subscriptions, recurring bills, calendar, notes, the passive income calculator and photo entry.',
  'Assinaturas e contas recorrentes': 'Subscriptions and recurring bills', 'Relatórios semanais e mensais em PDF': 'Weekly and monthly PDF reports',
  'Lançar por foto e anexos': 'Photo entry and attachments', 'App personalizável': 'Customisable app', ', ilimitados': ', unlimited',
  'Ativo': 'Active', 'Inativo': 'Inactive', 'Pagamento pendente': 'Payment pending', 'Aguardando pagamento': 'Awaiting payment', 'Inativa': 'Inactive',
  'Assinatura paga': 'Paid subscription', 'Mudar de plano': 'Change plan', 'Mudar para este': 'Switch to this', 'Seu plano': 'Your plan',
  'Cancelar assinatura': 'Cancel subscription', 'Assinar o FinRossi': 'Subscribe to FinRossi', 'Cobrança': 'Billing', 'Anual · 20% off': 'Yearly · 20% off',
  'Continuar para o pagamento': 'Continue to payment', 'Preparando o pagamento…': 'Preparing your payment…', 'Falta só pagar': 'Just pay to finish',
  'Pagar agora': 'Pay now', 'Total': 'Total',
  // Configurações
  'Aparência': 'Appearance', 'Tema': 'Theme', 'Escuro': 'Dark', 'Claro': 'Light', 'Azul': 'Blue', 'Cores': 'Colours', 'Cor do app': 'App colour',
  'Dourado': 'Gold', 'Verde': 'Green', 'Vinho': 'Burgundy', 'Bege': 'Beige', 'Cor personalizada': 'Custom colour', 'Personalize o app:': 'Make it yours:', 'FinRossi IA': 'FinRossi AI', 'Em breve': 'Coming soon', 'Uma assistente dentro do app, que entende o que você escreve.': 'An assistant inside the app that understands what you type.', 'Gastei 45 no mercado': 'Spent 45 on groceries', 'Pronto! Lancei': 'Done! I added', 'em Mercado, hoje.': 'under Groceries, today.', 'Lance gastos e receitas conversando': 'Add expenses and income just by chatting', 'Tire dúvidas sobre o app e o seu plano na hora': 'Get instant answers about the app and your plan', 'Pergunte sobre os seus números: "quanto gastei com mercado?"': 'Ask about your numbers: "how much did I spend on groceries?"', 'Recomendado': 'Recommended', 'Comece grátis por 30 dias, sem cartão de crédito. Mude de plano ou cancele quando quiser, sem fidelidade.': 'Start free for 30 days, no credit card. Change plans or cancel whenever you like, no lock-in.', '30 dias para testar, sem cartão': '30 days to try it, no card', 'Para conhecer o FinRossi sem compromisso e ver, em poucos dias, para onde vai o seu dinheiro.': 'Get to know FinRossi with no commitment and see, within days, where your money goes.', 'Receitas e despesas com gráfico': 'Income and expenses with a chart', 'Tema e cores do app do seu jeito': 'App theme and colours your way', 'Metas, cartões e calendário': 'Goals, cards and calendar', 'Lançar por foto': 'Photo entry', 'Para quem quer sair do aperto e saber exatamente para onde vai cada real.': 'For anyone who wants breathing room and to know exactly where every dollar goes.', 'Receitas e despesas por categoria': 'Income and expenses by category', 'Gráficos completos do mês': 'Full monthly charts', 'Investimentos: total e distribuição da carteira': 'Investments: total and portfolio allocation', 'Recomendado · melhor custo-benefício': 'Recommended · best value', 'Para quem quer organizar tudo e fazer o dinheiro sobrar no fim do mês.': 'For anyone who wants everything organised and money left over at the end of the month.', 'Tudo do Essencial, mais:': 'Everything in Essential, plus:', 'Lançar por foto: fotografe a nota e pronto': 'Photo entry: snap the receipt and you are done', 'Cartões de crédito: fatura e limite à vista': 'Credit cards: statement and limit at a glance', 'Contas recorrentes e assinaturas no automático': 'Recurring bills and subscriptions on autopilot', 'Metas com simulação e objetivos': 'Goals with simulation, plus tasks', 'Completo': 'Complete', 'Para quem quer construir patrimônio e acompanhar a própria evolução de perto.': 'For anyone building wealth who wants to follow their progress closely.', 'Tudo do Evolução, mais:': 'Everything in Growth, plus:', 'Saúde do patrimônio: sua nota financeira': 'Wealth health: your financial score', 'Dashboard e atalhos organizados do seu jeito': 'Dashboard and shortcuts arranged your way', '30 dias grátis, sem cartão': '30 days free, no card', 'Pagamento seguro': 'Secure payment', 'Seus dados são só seus': 'Your data stays yours', 'Farmácia': 'Pharmacy', 'Cartão Black': 'Black card', 'Titular': 'Cardholder', 'Cadastre seus cartões no visual que preferir e acompanhe a fatura do mês, o limite disponível e o que foi gasto em cada um.': 'Add your cards in the look you like and track each month’s statement, your available limit and what you spent on each one.', 'Fatura do mês': 'This month’s statement', 'Separada por cartão': 'Per card', 'Limite disponível': 'Available limit', 'Atualizado a cada compra': 'Updated with every purchase', 'Fechamento e vencimento': 'Closing and due dates', 'Sempre à vista': 'Always in sight', 'Limite total:': 'Total limit:', 'Fatura de outubro:': 'October statement:', 'ITSA4': 'ASX shares', 'LCI Itaú': 'Savings bond', 'Distribuição da carteira': 'Portfolio allocation', 'CDB Banco Inter': 'Term deposit', 'BOVA11': 'ASX 200 ETF', 'Tesouro Selic 2029': 'Government bond 2029', 'Renda Variável — ETF': 'Shares — ETF', 'renda fixa': 'fixed income', 'Todos os planos, até no Gratuito': 'Every plan, even Free', 'Deixe o app com a sua cara: escolha um dos temas ou qualquer cor de fundo. O dourado continua nos destaques e, em cores claras, as letras ficam escuras para facilitar a leitura.': 'Make the app feel like yours: pick one of the themes or any background colour. Gold stays on the highlights and, on light colours, the text turns dark so it is easy to read.', 'Suas cores favoritas': 'Your favourite colours', 'Salve e use em qualquer aparelho': 'Save them and use them on any device', 'Cores em todos os planos, até no Gratuito': 'Colours on every plan, even Free', 'Plano Patrimônio': 'Wealth plan', 'Deixe o app com a sua cara. Em todos os planos, até no Gratuito, você escolhe o tema, qualquer cor de fundo e os itens do menu. No Patrimônio, também os atalhos da tela inicial.': 'Make the app feel like yours. Every plan, even Free, lets you pick the theme, any background colour and the menu items. On Wealth, your home-screen shortcuts too.', 'Planos Evolução e Patrimônio': 'Growth and Wealth plans', 'Lançamento por foto': 'Photo entry', 'Fotografe a nota, o cupom ou o comprovante do Pix: o FinRossi lê o valor, a data, o estabelecimento e a categoria. Você confere e salva, sem digitar. A foto não sai do seu celular.': 'Snap a receipt or a payment confirmation: FinRossi reads the amount, the date, the merchant and the category. You check it and save, no typing. The photo never leaves your phone.', 'Estabelecimento': 'Merchant', 'Valor': 'Amount', 'Mercado Bom Preço': 'Fresh Market', 'Cor livre e atalhos: Plano Patrimônio': 'Any colour and shortcuts: Wealth plan', 'Personalize do seu jeito': 'Make it your own', 'Deixe o app com a sua cara. Em todos os planos você escolhe o tema e os itens do menu; no Patrimônio, qualquer cor de fundo e os atalhos da tela inicial.': 'Make the app feel like yours. Every plan lets you pick the theme and the menu items; on Wealth, any background colour and your home-screen shortcuts too.', 'Escuro, All Black, Claro ou Azul': 'Dark, All Black, Light or Blue', 'Itens do menu': 'Menu items', 'Mostre só o que usa': 'Show only what you use', 'Qualquer cor de fundo': 'Any background colour', 'Do jeito que preferir': 'However you like', 'Atalhos da tela inicial': 'Home-screen shortcuts', 'Na ordem que preferir': 'In the order you prefer', 'Teste as cores no celular lá em cima ↑': 'Try the colours on the phone above ↑', 'Vermelho': 'Red', 'Roxo': 'Purple', 'Lilás': 'Lilac', 'Teal': 'Teal', 'Âmbar': 'Amber', 'Efeitos': 'Effects',
  'Cursor neon': 'Neon cursor', 'Anel luminoso que acompanha o mouse': 'A glowing ring that follows the mouse', 'Padrão FinRossi': 'FinRossi default',
  'Usar Padrão FinRossi': 'Use FinRossi default', 'Escolha qualquer cor': 'Choose any colour', 'Escolher outra cor': 'Choose another colour',
  'Escolha uma cor abaixo e toque em "Salvar cor" para guardá-la aqui.': 'Choose a colour below and tap "Save colour" to keep it here.',
  'Pinta o fundo do app inteiro na cor escolhida. O dourado continua nos destaques; em cores claras, as letras ficam pretas.': 'Paints the whole app background in the chosen colour. Gold stays on highlights; on light colours, text turns black.',
  'Notificações': 'Notifications', 'Alertas de vencimento': 'Due date alerts', 'Avisos no celular, por e-mail e no painel': 'Alerts on your phone, by email and in the app',
  'Quando contas estiverem próximas': 'When bills are coming up', 'Nome de exibição': 'Display name', 'Seu nome': 'Your name', 'E-mail': 'Email', 'Email': 'Email',
  'Para alterar o email entre em contato com o suporte.': 'To change your email, contact support.', 'Toque na foto para trocar': 'Tap the photo to change it',
  'Meus dados financeiros': 'My financial data', 'Cada perfil tem suas próprias preferências de menu.': 'Each profile has its own menu preferences.',
  'As 4 telas da barra de baixo no celular. No computador, elas sobem para o topo do menu lateral.': 'The 4 screens in the bottom bar on your phone. On a computer, they move to the top of the side menu.',
  'Não suportado': 'Not supported', 'Bloqueado': 'Blocked', 'Desativado': 'Off', 'Idioma': 'Language', 'Português': 'Português', 'English': 'English',
  // Instalar o app (PWA)
  'Instalar o FinRossi': 'Install FinRossi', 'Instalar FinRossi': 'Install FinRossi', 'Instalar o app': 'Install the app', 'Instalar app': 'Install app',
  'Instalar aplicativo': 'Install app', 'Instalar agora': 'Install now', 'Abra direto da tela inicial, como um aplicativo': 'Open it straight from your home screen, like an app',
  'Abra o FinRossi direto da tela inicial': 'Open FinRossi straight from your home screen', 'Acesso rápido na tela inicial': 'Quick access from your home screen',
  'Adicionar à Tela de Início': 'Add to Home Screen', 'Adicionar à tela inicial': 'Add to home screen', 'No iPhone, são dois toques no Safari': 'On iPhone, it’s two taps in Safari',
  'na barra do Safari': 'in the Safari bar', 'Pelo menu do navegador, em dois toques': 'From the browser menu, in two taps', 'Toque no menu do navegador': 'Tap the browser menu',
  'Abrir no navegador': 'Open in browser', 'Para instalar, abra o app pelo endereço seguro': 'To install, open the app at the secure address',
  '. Pelo endereço de teste (sem o cadeado), os celulares não oferecem a instalação.': '. On the test address (without the padlock), phones don’t offer to install it.',
  'Você abriu o link dentro de outro app (Instagram, WhatsApp...), e por ali não dá para instalar. Toque no menu': 'You opened the link inside another app (Instagram, WhatsApp...), and it can’t be installed from there. Tap the menu',
  '— Safari no iPhone, Chrome no Android. Depois é só instalar por lá.': '— Safari on iPhone, Chrome on Android. Then install it from there.',
  '(os três pontos no canto)': '(the three dots in the corner)', 'Instalação cancelada.': 'Installation cancelled.', 'Não instalado': 'Not installed',
  // Login
  'Bem-vindo ao FinRossi': 'Welcome to FinRossi', 'Digite seu email e senha para acessar': 'Enter your email and password to log in', 'Senha': 'Password',
  'Esqueci minha senha': 'Forgot my password', 'Entrar na conta': 'Log in', 'Entrar com Google': 'Sign in with Google', 'Não tem conta?': 'Don’t have an account?',
  'Conheça os planos': 'See the plans', 'Redefinir senha': 'Reset password', 'Enviar link de redefinição': 'Send reset link', 'Voltar ao login': 'Back to login',
  'Digite seu email cadastrado e enviaremos um link para criar uma nova senha.': 'Enter your account email and we’ll send you a link to create a new password.',
  'Verificando...': 'Checking...', 'Verificando credenciais...': 'Checking your details...', 'Carregando...': 'Loading...', 'carregando...': 'loading...',
  'email@exemplo.com': 'email@example.com', 'seu@email.com': 'you@email.com', 'Aplicativo para construir sua riqueza': 'The app for building your wealth',
  'Controle financeiro pessoal simples e inteligente': 'Simple, smart personal finance', 'FinRossi, controle financeiro pessoal': 'FinRossi, personal finance', 'FinRossi, aplicativo para construir sua riqueza': 'FinRossi, the app for building your wealth',
  'FinRossi — Aplicativo para construir sua riqueza': 'FinRossi — The app for building your wealth', 'Precisa de ajuda?': 'Need help?',
  'Entre em contato com o suporte do FinRossi pelo WhatsApp ou e-mail.': 'Contact FinRossi support by WhatsApp or email.',
  'Ainda não tem conta? Conheça os planos e crie a sua →': 'Don’t have an account yet? See the plans and create yours →',
  // Manual (trechos)
  'Este manual explica cada funcionalidade do app. Navegue pelas seções abaixo para aprender a usar tudo. Se tiver dúvidas, entre em contato pelo suporte.': 'This guide explains every feature of the app. Browse the sections below to learn how to use everything. If you have questions, contact support.',
  'A tela principal do FinRossi. Mostra um resumo completo do mês selecionado.': 'FinRossi’s main screen. It shows a full summary of the selected month.',
  'Registre receitas e despesas': 'Record income and expenses', 'Como funciona': 'How it works', 'Funcionalidade': 'Feature', 'Conheça': 'Learn more',
  'O sistema verifica se já foi lançado — não vai duplicar': 'The app checks whether it’s already been added — no duplicates',
  'O total investido aparece no dashboard e nas metas automaticamente': 'The total invested shows on the dashboard and in your goals automatically',
  'O gráfico de distribuição mostra quanto está em cada tipo de investimento': 'The allocation chart shows how much is in each type of investment',
  'Cadastre cada posição com nome, valor, tipo e rentabilidade': 'Add each holding with its name, amount, type and return',
  'Crie notas com título, conteúdo, categoria e cor': 'Create notes with a title, content, category and colour',
  'Cada nota tem data e hora de criação automáticas': 'Each note gets its creation date and time automatically', 'Edite qualquer nota clicando no ícone de lápis': 'Edit any note by tapping the pencil icon',
  'A lista abaixo do calendário mostra todos os eventos do mês em ordem': 'The list below the calendar shows every event of the month in order',
  'Vermelho = vencido, Âmbar = vence hoje, Verde = futuro, Azul = receita': 'Red = overdue, Amber = due today, Green = upcoming, Blue = income',
  'calcula em quanto tempo você atinge cada meta': 'works out how long it will take to reach each goal', 'mostram receitas, despesas, saldo e total investido': 'show income, expenses, balance and total invested',
  'mostra a variação em relação ao mês anterior (▲ subiu, ▼ caiu)': 'shows the change from the previous month (▲ up, ▼ down)', 'mostram progresso de cada compra parcelada': 'show the progress of each instalment purchase',
  'para filtrar o dashboard inteiro': 'to filter the whole dashboard', 'para navegar entre meses': 'to move between months', 'para ver o gráfico de progresso': 'to see the progress chart',
  'para marcar como concluído': 'to mark as done', 'para encontrar notas rapidamente': 'to find notes quickly', 'para ver alertas quando estiver próximo': 'to get alerts when it’s close',
  'para criar todas as despesas do mês automaticamente': 'to create all of the month’s expenses automatically', 'no topo para navegar entre períodos': 'at the top to move between periods',
  'e mostram o nome do lançamento': 'and show the transaction name', 'dos seus investimentos e o IR': 'of your investments and the tax',
  'registre aportes em renda fixa, ações, CDB etc.': 'record contributions to fixed income, shares, term deposits, etc.',
  'salário, freelance, dividendos, vendas': 'salary, freelance work, dividends, sales', 'e defina nome, valor alvo e quanto já investiu': 'and set a name, target amount and how much you’ve already invested',
  'escolha a categoria e informe se é parcelado. O sistema divide automaticamente e lança cada parcela no mês correto': 'choose the category and say if it’s in instalments. The app splits it automatically and adds each instalment in the right month',
  'Clique em': 'Tap', 'Clique em qualquer': 'Tap any', 'Clique no': 'Tap the', 'Toque em': 'Tap', 'Use a': 'Use the', 'Use o': 'Use the', 'Defina a': 'Set the',
  'Informe a': 'Enter the', 'Informe o': 'Enter the', 'Abra o': 'Open', 'Selecione uma meta no': 'Choose a goal in the', 'Crie objetivos para': 'Create tasks for',
  'Todo mês clique em': 'Each month, tap', 'Atualize o valor investido clicando em': 'Update the amount invested by tapping', 'Cada conta mostra se já foi': 'Each bill shows whether it’s already been',
  'Dias com eventos têm um': 'Days with events have a', 'Despesas parceladas: informe o': 'Instalment expenses: enter the', 'ponto colorido': 'coloured dot',
  'quadradinho': 'checkbox', 'busca': 'search', 'cards de métricas': 'summary cards', 'filtro de mês': 'month filter', 'mês na tabela': 'month in the table',
  'clicando na flecha para ver o resumo de conclusões': 'by tapping the arrow to see a summary of what’s done', 'dia de vencimento': 'due date', 'ou': 'or', 'e o': 'and the',
  'e escolha': 'and choose', 'ou está': 'or is', 'ou no ícone de lápis': 'or the pencil icon', '— o sistema faz o restante': '— the app does the rest',
  '(Alta, Média, Baixa) para organizar melhor': '(High, Medium, Low) to stay organised', 'Hoje, Esta semana ou Este mês': 'Today, This week or This month',
  'não somam no total mensal': 'aren’t included in the monthly total', '(só você vê)': '(only you can see this)',
});

// ═══ App — mensagens (alertas, confirmações, avisos) ════════════════════════
I18N_EN_ADD({
  'Apagar todos os lançamentos deste perfil?': 'Delete all transactions in this profile?', 'As duas senhas não são iguais.': 'The two passwords don’t match.',
  'Atalhos voltaram ao padrão': 'Shortcuts reset to default', 'Cada posição precisa de uma tela diferente': 'Each position needs a different screen',
  'Dia inválido (1-31)': 'Invalid day (1–31)', 'Digite a renda mensal que você quer, por exemplo 8.000': 'Enter the monthly income you want, e.g. 8,000',
  'Digite seu email.': 'Enter your email.', 'Digite um nome válido.': 'Enter a valid name.', 'Email inválido — verifique o formato.': 'Invalid email — check the format.',
  'Escolha um arquivo de imagem.': 'Choose an image file.', 'Escreva algo antes de salvar': 'Write something before saving', 'Essa renda já está salva': 'That income is already saved',
  'Excluir este cartão?': 'Delete this card?', 'Excluir esta assinatura?': 'Delete this subscription?', 'Excluir esta meta?': 'Delete this goal?', 'Excluir esta nota?': 'Delete this note?',
  'Excluir este lançamento?': 'Delete this transaction?', 'Excluir este investimento?': 'Delete this investment?', 'Excluir esta conta?': 'Delete this bill?',
  'Habilitar nas configurações do navegador': 'Turn on in browser settings', 'Informe a descrição': 'Enter a description', 'Informe o nome': 'Enter a name',
  'Informe os 4 dígitos finais': 'Enter the last 4 digits', 'Lançamento não encontrado': 'Transaction not found', 'Valor inválido': 'Invalid amount', 'Valor alvo inválido': 'Invalid target amount',
  'Lido da foto. Confira os dados e toque em "Adicionar" para salvar.': 'Read from the photo. Check the details and tap "Add" to save.',
  // Lançar por foto (leitor de comprovantes e câmera)
  'Lido da foto. Não encontrei a data da compra: confira a data e toque em "Adicionar" para salvar.': 'Read from the photo. I couldn’t find the purchase date: check the date and tap "Add" to save.',
  'Lendo o comprovante': 'Reading the receipt', 'Preparando a foto…': 'Preparing the photo…', 'Lendo o texto da foto…': 'Reading the text in the photo…',
  'Carregando o leitor (só na primeira vez demora um pouco)…': 'Loading the reader (only slow the first time)…',
  'Conferindo a foto mais uma vez…': 'Checking the photo one more time…', 'Conferindo a loja pelo CNPJ…': 'Checking the store’s business number…','Organizando os dados…': 'Organising the details…',
  'Não consegui encontrar o valor nessa foto. Tente de novo com o comprovante esticado, bem iluminado e enquadrado — ou lance manualmente.': 'I couldn’t find the amount in this photo. Try again with the receipt flat, well lit and fully in frame — or add it manually.',
  'Não consegui abrir essa imagem. Tente outra foto.': 'Couldn’t open this image. Try another photo.',
  'Não foi possível carregar o leitor de fotos. Verifique a internet e tente de novo.': 'Couldn’t load the photo reader. Check your internet connection and try again.',
  'Não foi possível ler a foto. Tente novamente.': 'Couldn’t read the photo. Please try again.',
  'Fotografe o comprovante': 'Take a photo of the receipt', 'Enquadre o comprovante inteiro na moldura, com boa luz e o papel esticado.': 'Fit the whole receipt inside the frame, in good light and with the paper flat.',
  'Timer da câmera': 'Camera timer', 'Desligado': 'Off', 'Capturar': 'Capture', 'Trocar câmera': 'Switch camera',
  'Não encontrei uma câmera disponível. Use "Escolher da galeria".': 'No camera available. Use "Choose from gallery".',
  'O acesso à câmera foi bloqueado. Libere a câmera nas permissões do navegador ou use "Escolher da galeria".': 'Camera access is blocked. Allow the camera in your browser permissions or use "Choose from gallery".',
  'Nenhum dado para exportar.': 'Nothing to export.', 'Notificações bloqueadas. Acesse as configurações do navegador para permitir.': 'Notifications are blocked. Allow them in your browser settings.',
  'Não consegui abrir o anexo agora. Verifique a internet e tente de novo.': 'Couldn’t open the attachment. Check your internet connection and try again.',
  'Não consegui preparar a planilha. Verifique a internet e tente de novo.': 'Couldn’t prepare the spreadsheet. Check your internet connection and try again.',
  'Não deu para abrir esta imagem. Tente outra (JPG ou PNG).': 'Couldn’t open this image. Try another one (JPG or PNG).',
  'Não deu para salvar agora. Tente de novo.': 'Couldn’t save right now. Please try again.', 'Selecione ao menos uma opção.': 'Choose at least one option.',
  'Todos os lançamentos deste mês já foram gerados': 'All of this month’s transactions have already been created',
  'Toque em "Permitir" para o FinRossi usar a câmera.': 'Tap "Allow" so FinRossi can use the camera.', '✓ Preferências salvas!': '✓ Preferences saved!',
  'Código copiado ✓': 'Code copied ✓', 'Notificações ativadas! Você será avisado sobre vencimentos.': 'Notifications are on! You’ll be alerted about due dates.',
  'FinRossi: vencimento próximo': 'FinRossi: payment due soon', 'Este navegador não suporta notificações. Instale o app para receber alertas.': 'This browser doesn’t support notifications. Install the app to get alerts.',
  'No iPhone, as notificações funcionam com o FinRossi instalado: toque em Compartilhar → "Adicionar à Tela de Início" e abra o app por lá.': 'On iPhone, notifications work once FinRossi is installed: tap Share → "Add to Home Screen" and open the app from there.',
  'Ainda não sei responder isso. Vou passar sua pergunta para a equipe do FinRossi.': 'I can’t answer that yet. I’ll pass your question on to the FinRossi team.',
  'Não foi possível concluir agora. Tente de novo em instantes.': 'Couldn’t finish right now. Please try again shortly.',
  'Não foi possível falar com o servidor. Ele pode estar fora do ar.': 'Couldn’t reach the server. It may be down.',
  'O servidor demorou para responder. Tente de novo em instantes.': 'The server took too long to respond. Please try again shortly.',
  'Entre na sua conta para continuar.': 'Log in to continue.',
  // Restos visíveis ao cliente (1ª conferência em inglês)
  '* Fórmula: Patrimônio = Renda ÷ (taxa × (1 − IR%)). Já desconta o imposto de renda.': '* Formula: Wealth = Income ÷ (rate × (1 − tax%)). Tax on returns is already taken into account.',
  '/mês': '/month', '/ano': '/year', 'Ainda não temos': 'We don’t have', 'As': 'The', 'Os': 'The', 'Até': 'Until', 'De': 'From',
  'Cenário 1 (CDI)': 'Scenario 1 (cash rate)', 'Cenário 1: CDI atual (': 'Scenario 1: current cash rate (', 'Cenário 2 (sua taxa)': 'Scenario 2 (your rate)',
  'Cenário 2: sua taxa (': 'Scenario 2: your rate (', 'Registre todas as movimentações financeiras em 3 abas.': 'Record every financial movement across 3 tabs.',
  'Nome': 'Name', 'Um emoji, se quiser': 'An emoji, if you like', 'Ícone (opcional)': 'Icon (optional)', 'Teste (sem cobrança)': 'Trial (no charge)',
}, [
  // Textos com números e valores
  [/^(\d+) de (\d+) concluídos$/, '$1 of $2 done'],
  [/^(\d+) ativas$/, '$1 active'],
  [/^(\d+) ativos$/, '$1 active'],
  [/^(\d+)a (\d+)m$/, '$1y $2m'],
  [/^Falta acumular (.+), você tem (\d+)%$/, '$1 still to go — you have $2%'],
  [/^Você tem (\d+)% do necessário$/, 'You have $1% of what you need'],
  [/^Renda de (.+) por mês$/, 'Income of $1 per month'],
  [/^Remover renda de (.+)$/, 'Remove income of $1'],
  [/^(.+) por mês$/, '$1 per month'],
  [/^(.+) \(atual\)$/, '$1 (current)'],
  [/^Em (\d+) dias$/, 'In $1 days'],
  [/^Cobra em (\d+) dias?$/, 'Charges in $1 day(s)'],
  [/^Cobra hoje$/, 'Charges today'],
  [/^Faltam (\d+) dias? do período de teste\.$/, '$1 day(s) left in your free trial.'],
  [/^Gratuito \((\d+) dias\)$/, 'Free ($1 days)'],
  [/^Últimos (\d+) meses$/, 'Last $1 months'],
  [/^(\d+) lançamento\(s\) gerado\(s\) com sucesso!$/, '$1 transaction(s) created!'],
  [/^(\d+) parcelas de (.+) adicionadas!$/, '$1 instalments of $2 added!'],
  [/^Senha incorreta \((\d+) de 5\)\.$/, 'Wrong password ($1 of 5).'],
  [/^Muitas tentativas\. Tente de novo em (\d+) min\.$/, 'Too many attempts. Try again in $1 min.'],
  [/^Você pode salvar até (\d+) rendas\. Remova uma para incluir outra\.$/, 'You can save up to $1 incomes. Remove one to add another.'],
  [/^(.+) vence hoje$/, '$1 is due today'],
  [/^(.+) vence amanhã \(dia (\d+)\)$/, '$1 is due tomorrow (day $2)'],
  [/^Número final \((\d+) dígitos\)$/, 'Last $1 digits'],
  [/^Data 1ª parcela$/, 'First instalment date'],
  [/^Informe nome, banco, 4 dígitos finais, limite e dia de vencimento\.$/, 'Enter the name, bank, last 4 digits, limit and due day.'],
  [/^(Janeiro|Fevereiro|Março|Abril|Maio|Junho|Julho|Agosto|Setembro|Outubro|Novembro|Dezembro) de (\d{4})$/i, function(m, mes, ano){ return I18N_MESES_EN[mes.toLowerCase()] + ' ' + ano; }],
]);
var I18N_MESES_EN = { janeiro:'January', fevereiro:'February', 'março':'March', abril:'April', maio:'May', junho:'June', julho:'July', agosto:'August', setembro:'September', outubro:'October', novembro:'November', dezembro:'December' };

// ═══ Landing (finrossi.com.br) ═════════════════════════════════════════════
// Pagamento e dúvidas adaptados à Austrália (sem Pix, boleto, CPF ou Asaas, que são do Brasil)
I18N_EN_ADD({
  'FinRossi — início': 'FinRossi — home', 'Tela do app FinRossi': 'FinRossi app screen', 'Início': 'Home', 'Planos': 'Plans', 'Dúvidas': 'FAQ',
  'O app': 'The app', 'Como funciona': 'How it works', 'Acessar o FinRossi →': 'Open FinRossi →', 'Já tenho conta': 'I already have an account',
  'Seu dinheiro,': 'Your money,', 'finalmente organizado.': 'finally organised.', 'Testar grátis': 'Try it free', 'Começar grátis': 'Start free',
  'Criar conta grátis': 'Create a free account', 'Gratuito para começar. Sem cartão de crédito.': 'Free to start. No credit card needed.',
  'Controle suas receitas, despesas, investimentos e metas em um só lugar. Simples, inteligente e acessível.': 'Track your income, expenses, investments and goals in one place. Simple, smart and affordable.',
  'Simples e inteligente. Receitas, despesas, investimentos e metas — tudo em um só lugar, no celular e no computador.': 'Simple and smart. Income, expenses, investments and goals — all in one place, on your phone and computer.',
  'Controle financeiro pessoal': 'Personal finance', '— Controle financeiro pessoal simples e inteligente': '— Simple, smart personal finance', '— Aplicativo para construir sua riqueza': '— The app for building your wealth',
  // Telinha do app (exemplo)
  'Saldo do mês': 'Balance this month', 'Patrimônio líquido': 'Net worth', '↑ 4,2% no mês': '↑ 4.2% this month', 'R$ 31.400': '$31,400', 'R$ 48.320': '$48,320',
  'R$ 6.800': '$6,800', 'R$ 900': '$900', 'R$ 900,00': '$900.00', 'R$ 100,00': '$100.00', 'R$ 99,00': '$99.00', 'R$ 21,90': '$21.90', 'R$ 44,90': '$44.90',
  'R$ 2.879,60': '$2,879.60', '+ R$ 5.000,00': '+ $5,000.00', '− R$ 1.500,00': '− $1,500.00', '− R$ 620,40': '− $620.40', 'de R$ 20.000': 'of $20,000',
  'R$0 para começar': 'Free to start', '$0 para começar': 'Free to start', 'de $20,000': 'of $20,000', 'Mercado': 'Groceries', 'Aluguel': 'Rent', 'Aluguel,': 'Rent,', 'Academia': 'Gym', 'Netflix': 'Netflix', 'Spotify': 'Spotify',
  'Aluguel, todo dia 25': 'Rent, every 25th', 'Internet, todo dia 20': 'Internet, every 20th', 'Vence em 3 dias': 'Due in 3 days',
  'Meta: viagem para a Europa': 'Goal: trip to Europe', 'Viagem Europa': 'Europe trip', 'Reserva emergência': 'Emergency fund',
  // Recursos
  'Simples de usar,': 'Simple to use,', 'poderoso nos dados.': 'powerful with your data.',
  'Do lançamento diário até o planejamento de longo prazo — simples o suficiente para usar todo dia.': 'From daily entries to long-term planning — simple enough to use every day.',
  'Lance entradas e saídas rapidamente. Categorize, filtre por mês e veja exatamente para onde vai seu dinheiro.': 'Record money in and out quickly. Categorise, filter by month and see exactly where your money goes.',
  'Visualize sua evolução mensal, gastos por categoria e saldo em gráficos claros e modernos.': 'See your monthly progress, spending by category and balance in clear, modern charts.',
  'Registre seus investimentos em renda fixa e variável. Acompanhe o total investido e a distribuição da carteira.': 'Record your investments, from term deposits to shares. Track your total invested and how your portfolio is spread.',
  'Defina metas com valor alvo e acompanhe o progresso. Simule quanto tempo falta para atingir cada objetivo.': 'Set goals with a target amount and track your progress. See how long it will take to reach each one.',
  'Crie objetivos diários, semanais e mensais. Marque como concluído e acompanhe sua produtividade financeira.': 'Create daily, weekly and monthly tasks. Tick them off and keep your finances on track.',
  'Controle Netflix, Spotify, academia e todos os serviços mensais. Saiba exatamente quanto gasta por mês.': 'Keep track of Netflix, Spotify, the gym and every monthly service. Know exactly what you spend each month.',
  'Cadastre aluguel, luz, internet uma vez. O sistema gera os lançamentos automaticamente todo mês.': 'Add rent, power and internet once. The app records them for you every month.',
  'Veja todos os seus vencimentos no calendário. Nunca mais esqueça uma conta — tudo organizado por data.': 'See every due date on the calendar. Never forget a bill again — everything organised by date.',
  'Um bloco de notas integrado para anotar ideias, lembretes e decisões financeiras importantes.': 'A built-in notepad for ideas, reminders and important money decisions.',
  'Gráficos e relatórios': 'Charts and reports', 'Metas financeiras': 'Financial goals', 'Objetivos diários e mensais': 'Daily and monthly tasks',
  'Contas recorrentes': 'Recurring bills', 'Calendário de vencimentos': 'Due date calendar', 'Notas e anotações': 'Notes',
  'Acompanhe a evolução': 'Track your progress', 'Comece em menos': 'Get started in less', 'de 5 minutos.': 'than 5 minutes.',
  'Crie sua conta': 'Create your account', 'Email e senha. Acessa pelo celular, notebook ou tablet — sempre sincronizado.': 'Email and password. Use it on your phone, laptop or tablet — always in sync.',
  'Lance seus primeiros dados': 'Add your first entries', 'Receitas, despesas e investimentos em poucos cliques. Interface simples e rápida.': 'Income, expenses and investments in a few taps. Simple and fast.',
  'Veja gráficos, metas e calendário de vencimentos. Tudo atualizado em tempo real.': 'See charts, goals and your due date calendar. Everything updates in real time.',
  'Sem complicação. Sem planilha. Sem instalação.': 'No fuss. No spreadsheets. No installing.', 'Online — celular e notebook': 'Online — phone and laptop',
  // Planos
  'Escolha o plano': 'Choose the plan', 'ideal para você.': 'that suits you.', 'Escolha seu plano': 'Choose your plan', 'Planos disponíveis': 'Available plans',
  'Gratuito para experimentar ou assine direto o plano que faz sentido para você.': 'Try it free, or go straight to the plan that suits you.',
  'Comece grátis. Faça upgrade quando quiser. Cancele a qualquer momento.': 'Start free. Upgrade whenever you like. Cancel anytime.',
  'Para experimentar': 'To try it out', 'Para começar': 'To get started', 'Mais popular': 'Most popular', 'Premium': 'Premium',
  '30 dias para conhecer a plataforma.': '30 days to explore the platform.', 'Controle básico do dia a dia.': 'Everyday basics.',
  'Controle financeiro completo, do seu jeito.': 'Complete money management, your way.', 'O FinRossi completo, com relatórios e a saúde do seu patrimônio.': 'The complete FinRossi, with reports and your wealth health.',
  'Até 20 lançamentos': 'Up to 20 transactions', 'Gráfico básico': 'Basic chart', 'Lançamentos ilimitados': 'Unlimited transactions', 'Gráficos completos': 'Full charts',
  'Investimentos simples': 'Simple investments', 'Tudo do Essencial': 'Everything in Essential', 'Tudo do Evolução': 'Everything in Growth',
  'Metas de investimento': 'Investment goals', 'Assinaturas e recorrentes': 'Subscriptions and recurring bills', 'Calendário e recorrentes': 'Calendar and recurring bills',
  'Calculadora renda passiva': 'Passive income calculator', 'Relatórios semanais e mensais': 'Weekly and monthly reports', 'Lançar por foto, com anexos': 'Photo entry, with attachments',
  'App personalizável, do seu jeito': 'An app you can customise', 'Suporte prioritário': 'Priority support', 'Suporte': 'Support', 'Cancele quando quiser': 'Cancel anytime',
  'Sem cartão de crédito': 'No credit card', 'Anual': 'Yearly', 'Mensal': 'Monthly', 'Assinar Essencial': 'Get Essential', 'Assinar Evolução': 'Get Growth',
  'Assinar Patrimônio': 'Get Wealth', 'Plano selecionado': 'Selected plan', 'Plano:': 'Plan:', 'Plano ativado:': 'Plan activated:',
  'Gratuito — 30 dias grátis': 'Free — 30-day free trial', 'Os planos pagos em A$ chegam em breve. Comece pelo teste grátis.': 'Paid plans in AUD are coming soon. Start with the free trial.',
  'Pagamento por cartão, boleto ou Pix. Cancele quando quiser, sem fidelidade.': 'Paid plans billed securely in AUD. Cancel anytime, no lock-in contract.',
  // Dúvidas
  'Perguntas': 'Frequently asked', 'frequentes.': 'questions.', 'Funciona no celular e no computador?': 'Does it work on my phone and computer?',
  'Sim! O FinRossi funciona em qualquer dispositivo com navegador. Você pode instalar como app no celular Android e iPhone, e acessar pelo computador pelo mesmo link. Os dados ficam sincronizados automaticamente.': 'Yes! FinRossi works on any device with a web browser. You can install it as an app on Android and iPhone, and use it on your computer from the same link. Your data syncs automatically.',
  'Meus dados ficam seguros?': 'Is my data safe?',
  'Sim. Os dados ficam armazenados de forma segura no Firebase (Google). Cada usuário acessa somente seus próprios dados, e a equipe do FinRossi não acessa as suas informações financeiras.': 'Yes. Your data is stored securely on Google Firebase. Each user can only access their own data, and the FinRossi team doesn’t access your financial information.',
  'O que muda entre o Essencial e o Evolução?': 'What’s the difference between Essential and Growth?',
  'O Essencial tem o básico: lançamentos ilimitados, gráficos e investimentos simples. O Evolução inclui tudo isso mais metas, objetivos, calendário financeiro, controle de assinaturas, contas recorrentes, a calculadora de renda passiva e o lançamento por foto. As notas estão em todos os planos.': 'Essential covers the basics: unlimited transactions, charts and simple investments. Growth includes all of that plus goals, tasks, a financial calendar, subscription tracking, recurring bills, the passive income calculator and photo entry. Notes are included in every plan.',
  'Como funciona o plano Patrimônio?': 'How does the Wealth plan work?',
  'O Patrimônio é o plano completo do FinRossi: tudo do Evolução mais a saúde do patrimônio, relatórios semanais e mensais em PDF, app personalizável do seu jeito e, em breve, a FinRossi IA. O FinRossi é uma ferramenta de organização financeira: não presta consultoria nem recomenda investimentos.': 'Wealth is the complete FinRossi plan: everything in Growth plus wealth health, weekly and monthly PDF reports, a customisable app and, coming soon, FinRossi AI. FinRossi is a money organisation tool: it doesn’t provide financial advice or recommend investments.',
  'Como é feito o pagamento?': 'How does payment work?',
  'Via cartão de crédito ou boleto no plano mensal, e Pix ou cartão em até 3x sem juros no plano anual — tudo processado pelo Asaas. Seguro, rápido e sem dados do cartão armazenados no sistema.': 'Paid plans are billed in AUD by card through a secure payment partner. Your card details are never stored by FinRossi. Paid plans in Australia are coming soon — start with the free trial today.',
  'Posso cancelar quando quiser?': 'Can I cancel anytime?',
  'Sim, sem burocracia. Peça o cancelamento quando quiser pelo próprio app, em Minha Assinatura. Você continua com acesso até o fim do período pago.': 'Yes, no hassle. Cancel whenever you like in the app, under My subscription. You keep access until the end of the period you’ve paid for.',
  // Cadastro
  'Criar conta': 'Create account', 'Nome completo': 'Full name', 'Seu nome': 'Your name', 'Senha': 'Password', 'Mínimo 6 caracteres': 'At least 6 characters', 'Mínimo 8 caracteres': 'At least 8 characters',
  'WhatsApp': 'Mobile', 'Quero receber dicas, lembretes e ofertas do FinRossi por e-mail e WhatsApp. Posso cancelar quando quiser.': 'I’d like tips, reminders and offers from FinRossi by email and SMS. I can opt out anytime.',
  'Ao criar sua conta você concorda com nossos': 'By creating an account you agree to our', 'termos de uso': 'terms of use', 'e': 'and', 'política de privacidade': 'privacy policy',
  'Conta criada!': 'Account created!', 'Criando conta...': 'Creating account...', 'Preencha todos os campos.': 'Please fill in all fields.', 'Preencha os campos destacados em vermelho.': 'Please fill in the fields highlighted in red.', 'Preencha o campo destacado em vermelho.': 'Please fill in the field highlighted in red.',
  'A senha deve ter pelo menos 6 caracteres.': 'Your password must be at least 6 characters.', 'A senha deve ter pelo menos 8 caracteres.': 'Your password must be at least 8 characters.', 'Celular inválido — ex.: 0412 345 678.': 'Invalid mobile number — e.g. 0412 345 678.', 'Informe seu celular — ex.: 0412 345 678.': 'Enter your mobile number — e.g. 0412 345 678.',
  'Email já cadastrado': 'This email already has an account', 'Informe seu nome.': 'Enter your name.', 'Muitas tentativas. Aguarde alguns minutos e tente de novo.': 'Too many attempts. Wait a few minutes and try again.',
  'Os planos pagos em A$ chegam em breve. Comece pelo teste grátis': 'Paid plans in AUD are coming soon. Start with the free trial',
  // Rodapé
  'Política de Privacidade': 'Privacy Policy', 'Termos de Uso': 'Terms of Use', 'Contrato SaaS': 'Subscription agreement', 'LGPD': 'Data protection (Brazil)',
  'Cookies': 'Cookies', '© 2026 FinRossi. Todos os direitos reservados.': '© 2026 FinRossi. All rights reserved.',
  'Comece a controlar': 'Start managing', 'seu dinheiro hoje.': 'your money today.', 'Pagar agora →': 'Pay now →',
}, [
  // Mês abreviado (Out/26 → Oct/26)
  [/^(Jan|Fev|Mar|Abr|Mai|Jun|Jul|Ago|Set|Out|Nov|Dez)\/(\d{2})$/, function(m, mes, ano){ return { Jan:'Jan', Fev:'Feb', Mar:'Mar', Abr:'Apr', Mai:'May', Jun:'Jun', Jul:'Jul', Ago:'Aug', Set:'Sep', Out:'Oct', Nov:'Nov', Dez:'Dec' }[mes] + '/' + ano; }],
]);

// ═══ Passo a passo do primeiro acesso (js/app/41-passo-a-passo.js) ═══════════
I18N_EN_ADD({
  'Bem-vindo ao FinRossi': 'Welcome to FinRossi',
  'Em menos de um minuto, mostramos onde fica cada coisa no app. Você pode pular quando quiser.': 'In under a minute, we’ll show you where everything is in the app. You can skip at any time.',
  'Seu resumo do mês: quanto entrou, quanto saiu, o saldo e o seu patrimônio. É a tela que abre sempre que você entra.': 'Your monthly summary: money in, money out, balance and net worth. It’s the screen you see every time you log in.',
  'Aqui você registra receitas, despesas e investimentos. Leva poucos segundos, e o dashboard atualiza na hora.': 'Record income, expenses and investments here. It takes seconds, and the dashboard updates straight away.',
  'Todos os seus lançamentos, como um extrato. Filtre por mês e categoria, edite ou apague.': 'All your transactions, like a statement. Filter by month and category, edit or delete.',
  'Acompanhe onde o seu dinheiro está aplicado e quanto ele já rendeu.': 'Track where your money is invested and how much it has earned.',
  'Defina o que quer conquistar, como a reserva de emergência, e veja o progresso a cada mês.': 'Set what you want to achieve, like an emergency fund, and watch your progress each month.',
  'Controle a fatura e os gastos de cada cartão, sem surpresa no vencimento.': 'Keep track of each card’s bill and spending, with no surprises on the due date.',
  'Investimentos, cartões, relatórios, o Manual, as configurações e todo o resto ficam aqui.': 'Investments, cards, reports, the Guide, settings and everything else live here.',
  'Do seu jeito': 'Your way',
  'Tocando no seu nome você abre as configurações: cores do app, tema claro ou escuro e os itens do menu.': 'Tap your name to open settings: app colours, light or dark theme and menu items.',
  'Ficou com alguma dúvida? O Manual explica cada tela. Este passo a passo também fica lá, para ver de novo.': 'Got a question? The Guide explains every screen. This walkthrough is there too, so you can see it again.',
  'Tudo pronto!': 'All set!',
  'Que tal começar registrando a sua primeira receita? É o primeiro passo para ver o seu dinheiro crescer.': 'Why not start by recording your first income? It’s the first step to watching your money grow.',
  'Fazer meu primeiro lançamento': 'Add my first transaction', 'Começar': 'Start', 'Próximo': 'Next', 'Voltar': 'Back', 'Pular': 'Skip',
  'Passo a passo': 'Walkthrough', 'Cartões de crédito': 'Credit cards',
}, [
  [/^(\d+) de (\d+)$/, '$1 of $2'],
]);

// ═══ Login: acesso da equipe (js/app/29-login.js) ═══════════════════════════
I18N_EN_ADD({ 'Acesso da equipe': 'Team access', 'Somente para a equipe do FinRossi': 'FinRossi team only', 'Entrar com Google': 'Sign in with Google' });

// ═══ Editar cliente: WhatsApp (pacote da equipe) ═══════════════════════════
I18N_EN_ADD({
  'Com DDD. Deixe em branco para remover.': 'With area code. Leave blank to remove.',
  'Celular da Austrália. Deixe em branco para remover.': 'Australian mobile. Leave blank to remove.',
  'WhatsApp inválido: use DDD + número, ex.: (11) 98765-4321.': 'Invalid WhatsApp: use area code + number, e.g. (11) 98765-4321.',
  'WhatsApp inválido: use o celular com 10 números, ex.: 0412 345 678.': 'Invalid WhatsApp: use a 10-digit mobile, e.g. 0412 345 678.',
});

// ═══ Clientes: janela "Atividade do cliente" (pacote da equipe) ═════════════
I18N_EN_ADD({
  'Online agora': 'Online now', 'Offline': 'Offline', 'Última entrada no sistema': 'Last sign-in', 'Dias com acesso': 'Days active',
  'Cadastro': 'Signed up', 'Dias em que abriu o app': 'Days the app was opened', 'horário da 1ª entrada do dia': 'time of first sign-in that day',
  'ainda não foi visto no app': 'not seen in the app yet', 'nenhuma ainda': 'none yet', 'Carregando…': 'Loading…',
  'Ver atividade: online agora e últimas entradas no app': 'View activity: online now and recent sign-ins',
}, [
  [/^entrou (hoje|ontem) às (\d{2}:\d{2})$/, function(m, d, h){ return 'signed in ' + (d === 'hoje' ? 'today' : 'yesterday') + ' at ' + h; }],
  [/^entrou em (\d{2}\/\d{2}\/\d{4}) às (\d{2}:\d{2})$/, 'signed in on $1 at $2'],
  [/^visto por último (hoje|ontem) às (\d{2}:\d{2})$/, function(m, d, h){ return 'last seen ' + (d === 'hoje' ? 'today' : 'yesterday') + ' at ' + h; }],
  [/^visto por último em (\d{2}\/\d{2}\/\d{4}) às (\d{2}:\d{2})$/, 'last seen on $1 at $2'],
  [/^(hoje|ontem) às (\d{2}:\d{2})$/, function(m, d, h){ return (d === 'hoje' ? 'today' : 'yesterday') + ' at ' + h; }],
  [/^em (\d{2}\/\d{2}\/\d{4}) às (\d{2}:\d{2})$/, 'on $1 at $2'],
  [/^(\d+) nos últimos (\d+) dias$/, '$1 in the last $2 days'],
  [/^Nenhuma entrada registrada nos últimos (\d+) dias\. \(Este registro começou em (.+)\.\)$/, 'No sign-ins recorded in the last $1 days. (This log started on $2.)'],
]);

// ═══ Categorias ocultas (Editar lançamento) e tempo no app (tela Clientes) ═══
I18N_EN_ADD({
  'Categorias ocultas': 'Hidden categories', 'editar': 'edit',
  'Tempo médio no app': 'Average time in app', 'ainda sem visitas medidas': 'no visits measured yet',
  'Quanto tempo, em média, cada visita ao app dura (clientes, últimos 30 dias)': 'How long each visit to the app lasts on average (clients, last 30 days)',
  'menos de 1 min': 'under 1 min',
}, [
  [/^por visita · (\d+) visita\(s\) em (\d+) dias$/, 'per visit · $1 visit(s) in $2 days'],
  [/^(.+) por visita · (\d+) visita\(s\)$/, '$1 per visit · $2 visit(s)'],
  [/^Tempo total \((\d+) dias\)$/, 'Total time ($1 days)'],
]);

// ═══ Dock de favoritos (computador, menu minimizado) ═══════════════════════
I18N_EN_ADD({ 'Favoritos': 'Favourites', 'Mostrar o menu completo': 'Show the full menu', 'Mostrar o menu': 'Show the menu', 'Minimizar o menu': 'Minimise the menu' });

// ═══ Editor de favoritos (js/app/34-barra-atalhos.js) ══════════════════════
I18N_EN_ADD({
  'Seus favoritos': 'Your favourites', 'Favoritos': 'Favourites', 'Editar': 'Edit', 'Editar favoritos': 'Edit favourites',
  'Os 4 primeiros ficam na barra do celular. No computador, o dock mostra até 6.': 'The first 4 go in the phone bar. On a computer, the dock shows up to 6.',
  'celular e computador': 'phone and computer', 'só no computador': 'computer only', 'Adicionar': 'Add', '(limite de 6 atingido)': '(limit of 6 reached)',
  'Nenhum favorito. Toque numa tela abaixo para adicionar.': 'No favourites. Tap a screen below to add it.',
  'Todas as telas do seu plano já estão nos favoritos.': 'All screens in your plan are already favourites.',
  'Escolha pelo menos um favorito.': 'Choose at least one favourite.', 'Favoritos voltaram ao padrão': 'Favourites reset to default',
  'Escolher e organizar os favoritos': 'Choose and arrange favourites', 'Disponível em outro plano': 'Available on another plan',
  'Tirar dos favoritos': 'Remove from favourites', 'Subir': 'Move up', 'Descer': 'Move down',
  'As telas que você mais usa: as 4 primeiras ficam na barra de baixo do celular; no computador, aparecem até 6 no dock (com o menu minimizado). Também dá para editar segurando o dedo na barra do celular ou pelo lápis do dock.': 'The screens you use most: the first 4 go in the phone’s bottom bar; on a computer, up to 6 appear in the dock (with the menu minimised). You can also edit by holding your finger on the phone bar or with the dock’s pencil.',
}, [
  [/^\((\d+) de 6\)$/, '($1 of 6)'],
]);

// ═══ Convite para ativar as notificações (js/app/32-notificacoes.js) ═══════
I18N_EN_ADD({
  'Ative as notificações': 'Turn on notifications', 'Ativar notificações': 'Turn on notifications', 'Lembrar depois': 'Remind me later', 'Não perguntar mais': 'Don’t ask again',
  'Avisamos no seu aparelho quando uma conta, assinatura ou fatura do cartão estiver para vencer: 2 dias antes, na véspera e no dia. Assim nada passa do prazo.': 'We’ll let you know on your device when a bill, subscription or card statement is about to fall due: 2 days before, the day before and on the day. So nothing slips past.',
  'Avisos no aparelho (com o app aberto) e no painel: 2 dias antes, na véspera e no dia': 'Alerts on your device (with the app open) and on the dashboard: 2 days before, the day before and on the day',
});

// ═══ Paguei / Vou pagar (js/app/32-notificacoes.js) ════════════════════════
I18N_EN_ADD({
  'Paguei': 'Paid', 'Vou pagar': 'Will pay', 'Desfazer': 'Undo', 'Lançamento desfeito.': 'Transaction undone.',
  'Lança a despesa automaticamente, com a data do vencimento.': 'Adds the expense automatically, with the due date.',
  'Marca a fatura deste mês como paga (as compras do cartão já estão nos seus lançamentos).': 'Marks this month’s statement as paid (your card purchases are already in your transactions).',
  'Não encontramos essa conta. Ela pode ter sido apagada.': 'We couldn’t find that bill. It may have been deleted.',
}, [
  [/^Pronto! (.+) \((.+)\) foi lançada como despesa\.$/, 'Done! $1 ($2) was added as an expense.'],
  [/^(.+) já estava marcada como paga\.$/, '$1 was already marked as paid.'],
  [/^(.+) já está paga\.$/, '$1 is already paid.'],
  [/^(.+) marcada como paga\. As compras do cartão já estão nos seus lançamentos\.$/, '$1 marked as paid. Your card purchases are already in your transactions.'],
  [/^Vence hoje, dia (\d+)/, 'Due today, the $1'], [/^Vence amanhã, dia (\d+)/, 'Due tomorrow, the $1'], [/^Vence em (\d+) dias, dia (\d+)/, 'Due in $1 days, the $2'], [/^Venceu, dia (\d+)/, 'Overdue, the $1'],
]);

// ═══ Previstos no dashboard, Paguei com a data de hoje e aceite do WhatsApp ═══
I18N_EN_ADD({
  'Lembretes pelo WhatsApp': 'WhatsApp reminders', 'Com os botões Paguei e Vou pagar': 'With the Paid and Will pay buttons',
  'Quero receber pelo WhatsApp': 'Get reminders on WhatsApp', 'Não quero mais pelo WhatsApp': 'Stop WhatsApp reminders',
  'Desativado': 'Off', 'Aceito': 'Accepted', 'Ativo': 'On', 'Indisponível': 'Unavailable', 'Seu WhatsApp': 'Your WhatsApp',
  'Receba o aviso das suas contas no WhatsApp e responda Paguei para lançar na hora.': 'Get your bill reminders on WhatsApp and reply Paid to record them straight away.',
  'Li e aceito receber os lembretes pelo WhatsApp': 'I have read and agree to receive reminders on WhatsApp',
  'Agora não': 'Not now', 'Aceitar': 'Accept', 'Pronto! Seu aceite foi registrado.': 'Done! Your consent has been recorded.',
  'Pronto, os lembretes pelo WhatsApp foram cancelados.': 'Done, WhatsApp reminders have been cancelled.',
  'Parar de receber os lembretes pelo WhatsApp?': 'Stop receiving reminders on WhatsApp?', 'Pagamento desfeito.': 'Payment undone.',
  'Avisos no aparelho (mesmo com o app fechado) e no painel: 2 dias antes, na véspera e no dia': 'Alerts on your device (even with the app closed) and on the dashboard: 2 days before, the day before and on the day',
}, [
  [/^\+ (.+) a receber até o fim do mês$/, '+ $1 to come in by the end of the month'],
  [/^\+ (.+) a pagar até o fim do mês$/, '+ $1 to pay by the end of the month'],
  [/^Previsto no fim do mês: (.+)$/, 'Expected at the end of the month: $1'],
  [/^Pronto! (.+) \((.+)\) foi lançada como despesa de hoje\.$/, 'Done! $1 ($2) was added as today’s expense.'],
  [/^Pronto! (.+) \((.+)\) foi paga hoje e saiu do seu saldo\.$/, 'Done! $1 ($2) was paid today and taken from your balance.'],
  [/^Você aceitou em (.+) · número (.+)\. (.*)$/, function(m, d, n, r){ return 'You accepted on ' + d + ' · number ' + n + '. ' + ({ 'Os lembretes começam assim que o WhatsApp do FinRossi estiver no ar.': 'Reminders start as soon as FinRossi’s WhatsApp is live.', 'Lembretes ligados.': 'Reminders on.', 'Para começar, responda SIM na mensagem que enviamos no WhatsApp.': 'To start, reply YES to the message we sent on WhatsApp.' }[r] || r); }],
]);

// ═══ Favoritos no "Mais" do celular ═════════════════════════════════════════
I18N_EN_ADD({
  'Seus favoritos': 'Your favourites', 'barra do celular': 'phone bar', 'Mais do celular': 'phone More menu',
  'Os 4 primeiros ficam na barra de baixo do celular; o 5º e o 6º, no topo do Mais. No computador, o dock mostra os 6.': 'The first 4 go in the phone’s bottom bar; the 5th and 6th at the top of More. On a computer, the dock shows all 6.',
  'Escolha até 6 favoritos: os 4 primeiros ficam na barra de baixo e os outros aparecem aqui.': 'Choose up to 6 favourites: the first 4 go in the bottom bar and the others show up here.',
  'As telas que você mais usa: as 4 primeiras ficam na barra de baixo do celular e as outras no topo do Mais; no computador, aparecem as 6 no dock (com o menu minimizado). Também dá para editar pelo Mais, segurando o dedo na barra do celular ou pelo lápis do dock.': 'The screens you use most: the first 4 go in the phone’s bottom bar and the others at the top of More; on a computer, all 6 appear in the dock (with the menu minimised). You can also edit from More, by holding your finger on the phone bar or with the dock’s pencil.',
});

// ═══ Barra do celular com 5 favoritos ═══════════════════════════════════════
I18N_EN_ADD({
  'Os 5 primeiros ficam na barra de baixo do celular; o 6º, no topo do Mais. No computador, o dock mostra os 6.': 'The first 5 go in the phone’s bottom bar; the 6th at the top of More. On a computer, the dock shows all 6.',
  'Escolha até 6 favoritos: os 5 primeiros ficam na barra de baixo e o 6º aparece aqui.': 'Choose up to 6 favourites: the first 5 go in the bottom bar and the 6th shows up here.',
  'As telas que você mais usa: as 5 primeiras ficam na barra de baixo do celular e a 6ª no topo do Mais; no computador, aparecem as 6 no dock (com o menu minimizado). Também dá para editar pelo Mais, segurando o dedo na barra do celular ou pelo lápis do dock.': 'The screens you use most: the first 5 go in the phone’s bottom bar and the 6th at the top of More; on a computer, all 6 appear in the dock (with the menu minimised). You can also edit from More, by holding your finger on the phone bar or with the dock’s pencil.',
});

// ═══ Favoritos: no máximo 5 ═════════════════════════════════════════════════
I18N_EN_ADD({
  'Até 5 favoritos: ficam na barra de baixo do celular (com o Mais) e no dock do computador.': 'Up to 5 favourites: they go in the phone’s bottom bar (with More) and in the computer dock.',
  'Seus 5 favoritos ficam na barra de baixo. Toque em Editar para escolher.': 'Your 5 favourites live in the bottom bar. Tap Edit to choose them.',
  'As telas que você mais usa, até 5: ficam na barra de baixo do celular (com o Mais) e no dock do computador (com o menu minimizado). Também dá para editar pelo Mais, segurando o dedo na barra do celular ou pelo lápis do dock.': 'The screens you use most, up to 5: they go in the phone’s bottom bar (with More) and in the computer dock (with the menu minimised). You can also edit from More, by holding your finger on the phone bar or with the dock’s pencil.',
}, [
  [/^\((\d+) de (\d+)\)$/, '($1 of $2)'], [/^\(limite de (\d+) atingido\)$/, '(limit of $1 reached)'],
]);

I18N_EN_ADD({ 'Perfil e configurações': 'Profile and settings' });

// ═══ Planos atualizados (01/11/2026): favoritos em todos, lembretes no Evolução, dashboard no Patrimônio ═══
I18N_EN_ADD({
  'Tema, cores e favoritos do seu jeito': 'Theme, colours and favourites your way',
  'Lembretes das contas no celular, com "Paguei" que já lança': 'Bill reminders on your phone, with a "Paid" button that records it',
  'Dashboard organizado do seu jeito': 'A dashboard arranged your way',
  'Lembretes das contas com Paguei / Vou pagar': 'Bill reminders with Paid / Will pay',
  'Tudo do Evolução + relatórios, saúde do patrimônio e dashboard organizado do seu jeito.': 'Everything in Growth + reports, wealth health and a dashboard arranged your way.',
  'Tudo do Evolução + saúde do patrimônio, relatórios em PDF e dashboard organizado do seu jeito.': 'Everything in Growth + wealth health, PDF reports and a dashboard arranged your way.',
  'O Patrimônio é o plano completo do FinRossi: tudo do Evolução mais a saúde do patrimônio, relatórios semanais e mensais em PDF, dashboard organizado do seu jeito e, em breve, a FinRossi IA. O FinRossi é uma ferramenta de organização financeira: não presta consultoria nem recomenda investimentos.': 'Wealth is the complete FinRossi plan: everything in Growth plus wealth health, weekly and monthly PDF reports, a dashboard arranged your way and, coming soon, FinRossi AI. FinRossi is a money organisation tool: it doesn’t provide financial advice or recommend investments.',
  'Pausado': 'Paused', 'Evolução e Patrimônio': 'Growth and Wealth', 'Ver planos': 'See plans',
  'Seu plano atual não tem contas recorrentes, assinaturas e cartões, então os lembretes estão pausados.': 'Your current plan doesn’t include recurring bills, subscriptions and cards, so reminders are paused.',
  'Os lembretes pelo WhatsApp avisam das contas recorrentes, assinaturas e faturas de cartão, que fazem parte dos planos Evolução e Patrimônio.': 'WhatsApp reminders cover recurring bills, subscriptions and card statements, which are part of the Growth and Wealth plans.',
});

// ═══ Avaliar o FinRossi (js/app/42-avaliacao.js) ═══════════════════════════
I18N_EN_ADD({
  'Avaliar o FinRossi': 'Rate FinRossi', 'Conte o que está achando': 'Tell us what you think', 'Avalie o FinRossi': 'Rate FinRossi', 'Sua avaliação': 'Your rating',
  'Sua opinião ajuda a deixar o app cada vez melhor.': 'Your feedback helps make the app better and better.',
  'Mudou de ideia? Pode atualizar quando quiser.': 'Changed your mind? You can update it anytime.',
  'Toque nas estrelas': 'Tap the stars', 'Muito ruim': 'Very poor', 'Ruim': 'Poor', 'Bom': 'Good', 'Muito bom': 'Very good', 'Excelente': 'Excellent',
  'Conte o que está achando (opcional)': 'Tell us what you think (optional)', '(opcional)': '(optional)',
  'O que você mais gosta? O que podemos melhorar?': 'What do you like most? What could we improve?',
  'Enviar avaliação': 'Send rating', 'Atualizar avaliação': 'Update rating', 'Enviando…': 'Sending…',
  'Obrigado pela avaliação! Ficamos muito felizes.': 'Thanks for your rating! We’re really glad.',
  'Obrigado pela avaliação! Vamos usar para melhorar o FinRossi.': 'Thanks for your rating! We’ll use it to improve FinRossi.',
  'Sem conexão agora. Tente de novo em instantes.': 'No connection right now. Please try again shortly.',
  'Não deu para enviar agora. Tente de novo em instantes.': 'Couldn’t send it right now. Please try again shortly.',
}, [
  [/^Sua nota: (\d) de 5 · toque para mudar$/, 'Your rating: $1 of 5 · tap to change'],
  [/^Sua avaliação: (\d) de 5 · mudar$/, 'Your rating: $1 of 5 · change'],
  [/^(\d) estrelas?: (.+)$/, function(m, n, r){ return n + ' star' + (n === '1' ? '' : 's'); }],
]);

// ═══ Auditoria de 30/11/2026 — textos achados em português nas telas em inglês ══════════════
I18N_EN_ADD({
  'Toque numa categoria para tirar do gráfico': 'Tap a category to hide it from the chart', 'Tirar do gráfico': 'Hide from chart',
  'Saídas': 'Outgoings', 'Excluir lançamento': 'Delete transaction', 
  'Atualizar saldo': 'Update balance', 'Editar meta': 'Edit goal', 'Excluir meta': 'Delete goal', ', saldo final': ', final balance',
  'de 100': 'out of 100', 'O que compõe seu score': 'What makes up your score', 'Nível da sua saúde financeira este mês': 'Your financial health level this month',
  'Taxa de poupança': 'Savings rate', 'Estabilidade de gastos': 'Spending stability', 'Hábito de investir': 'Investing habit', 'Consistência de registro': 'Recording consistency',
  
  'Quanto sobra da renda depois das despesas': 'How much of your income is left after expenses',
  'Quantos meses de despesas seu patrimônio cobre': 'How many months of expenses your wealth covers',
  'Quão previsíveis são seus gastos mês a mês': 'How predictable your spending is month to month',
  'Se você investe com regularidade': 'Whether you invest regularly', 'Quantos dias você registrou lançamentos': 'How many days you recorded transactions',
  'poucos dados ainda': 'not enough data yet', 'Resumo do período': 'Period summary', 'sem base anterior': 'no previous data', 'sem receita': 'no income',
  'Guardado da renda': 'Saved from income', 'Score calculado com os dados de hoje.': 'Score calculated with today’s data.',
  'Aplicado no período': 'Invested in the period', 'Total da carteira': 'Portfolio total', 'Parte da sobra investida': 'Share of the surplus invested',
  'Contas fixas do próximo período': 'Fixed bills for the next period',
  'Veja quanto patrimônio precisa para gerar a renda mensal que você quer': 'See how much wealth you need to generate the monthly income you want',
  'Nenhuma assinatura ou conta recorrente vence no próximo período.': 'No subscription or recurring bill is due in the next period.',
  'Você já chegou lá': 'You’re already there', 'Seu patrimônio já cobre essa renda': 'Your wealth already covers this income', 'Mais de 100 anos': 'More than 100 years',
  'Veja quanto patrimônio precisa para gerar R$5k, R$10k ou R$120k por mês': 'See how much wealth you need to generate $5k, $10k or $120k a month',
  
}, [
  [/^Parcelas em andamento — (\d+) compra\(s\)$/, 'Instalments in progress — $1 purchase(s)'],
  [/^(.+)\/mês$/, function(m, a){ return t(a) + '/month'; }],
  [/^([^,]+), (crédito|débito|transferência|pix|dinheiro|boleto|outro)$/i, function(m, c, mt){
    return t(c) + ', ' + ({ 'crédito':'credit', 'débito':'debit', 'transferência':'transfer', 'pix':'Pix', 'dinheiro':'cash', 'boleto':'boleto', 'outro':'other' })[mt.toLowerCase()]; }],
  [/^(\d+) anos? e (\d+) m[eê]s(?:es)?$/, function(m, a, b){ return a + (a === '1' ? ' year' : ' years') + ' and ' + b + (b === '1' ? ' month' : ' months'); }],
  [/^(\d+) anos?$/, function(m, a){ return a + (a === '1' ? ' year' : ' years'); }],
  [/^([\d.,]+) m[eê]s(?:es)?$/, function(m, a){ return a + (a === '1' ? ' month' : ' months'); }],
  [/^(\d+) meses analisados$/, '$1 months analysed'],
  [/^(\d+) dias? este mês$/, function(m, a){ return a + (a === '1' ? ' day' : ' days') + ' this month'; }],
  [/^até (\d{2}\/\d{2}\/\d{4})$/, 'by $1'],
  [/^× (\d+) meses = (.+) total$/, '× $1 months = $2 total'],
  [/^Você tem ([\d.,]+%) do necessário$/, 'You have $1 of what you need'],
  [/^Falta acumular (.+), você tem ([\d.,]+%)$/, '$1 still to go — you have $2'],
  [/^(\d+) lançamentos?$/, function(m, n){ return n + (n === '1' ? ' transaction' : ' transactions'); }],
  [/^de 100, (.+)$/, function(m, n){ return 'out of 100, ' + t(n.charAt(0).toUpperCase() + n.slice(1)).toLowerCase(); }],
  [/^(\S*\d[\d.,]*) de (\S*\d[\d.,]*)$/, '$1 of $2'],
  [/^FinRossi\. Relatório gerado a partir dos lançamentos registrados no app\. Gerado em (.+) às (.+)\.$/, 'FinRossi. Report generated from the transactions recorded in the app. Generated on $1 at $2.'],
  // Recomendações do relatório
  [/^As despesas passaram as receitas em (.+) (no mês|na semana|no período)\. Vale revisar os maiores gastos abaixo\.$/, function(m, v, p){ return 'Expenses exceeded income by ' + v + ' ' + _relPerEN(p) + '. It’s worth reviewing the biggest expenses below.'; }],
  [/^Você guardou (.+) da renda (no mês|na semana|no período)\. Uma meta saudável é guardar pelo menos 10%\.$/, function(m, v, p){ return 'You saved ' + v + ' of your income ' + _relPerEN(p) + '. A healthy target is to save at least 10%.'; }],
  [/^Você guardou (.+) da renda (no mês|na semana|no período)\. Acima dos 20% recomendados\.$/, function(m, v, p){ return 'You saved ' + v + ' of your income ' + _relPerEN(p) + '. Above the recommended 20%.'; }],
  [/^Os gastos com (.+) subiram (.+) em relação ao período anterior \(mais (.+)\)\.$/, function(m, c, v, x){ return 'Spending on ' + t(c) + ' rose ' + v + ' compared with the previous period (' + x + ' more).'; }],
  [/^Suas despesas caíram (.+) em relação ao período anterior\.$/, 'Your expenses fell $1 compared with the previous period.'],
  [/^Sobraram (.+) e nada foi investido (no mês|na semana|no período)\. Investir parte da sobra ajuda a reserva a crescer\.$/, function(m, v, p){ return v + ' was left over and nothing was invested ' + _relPerEN(p) + '. Investing part of the surplus helps your savings grow.'; }],
  [/^Suas assinaturas somam (.+) por mês, (.+) da renda\. Confira se usa todas\.$/, 'Your subscriptions add up to $1 a month, $2 of your income. Check that you use them all.'],
  [/^No próximo período vencem (\d+) contas? fixas?, somando (.+)\.$/, function(m, n, v){ return n + (n === '1' ? ' fixed bill is' : ' fixed bills are') + ' due in the next period, totalling ' + v + '.'; }],
  // Por último: "parte · parte · parte" — traduz cada parte que tiver tradução (tipo de investimento, descrição do score…)
  [/^(.+ · .+)$/, function(m){ return m.split(' · ').map(function(p){ return t(p.replace(/(\d)% a\.a\.$/, '$1% p.a.')); }).join(' · '); }],
]);
function _relPerEN(p){ return p === 'na semana' ? 'this week' : p === 'no período' ? 'in the period' : 'this month'; }

// ═══ Comercial (/comercial/) — 30/11/2026 ════════════════════════════════════
I18N_EN_ADD({
  'FinRossi — Seu dinheiro, finalmente organizado': 'FinRossi — Your money, finally organised',
  'Conheça o FinRossi.': 'Meet FinRossi.',
  'No fim do mês, para onde foi o seu dinheiro?': 'At the end of the month, where did your money go?',
  'Delivery': 'Takeaway', 'Combustível': 'Fuel', 
  'Patrimônio, receitas e despesas em um painel só, atualizados na hora.': 'Net worth, income and expenses in one dashboard, updated instantly.',
  'Tire uma foto da nota.': 'Take a photo of the receipt.', 'O FinRossi lê para você.': 'FinRossi reads it for you.',
  'SUPERMERCADO': 'SUPERMARKET', 'Arroz 5kg': 'Rice 5kg', 'Café 500g': 'Coffee 500g', 'Frutas': 'Fruit',
  'TOTAL': 'TOTAL', 
  'Pagamento': 'Payment', 'Supermercado': 'Supermarket',
  'Lançado em segundos': 'Recorded in seconds',
  'Metas que andam': 'Goals that move', 'com você.': 'with you.',
  'Viagem de férias': 'Holiday trip',
  'Faltam 5 meses no seu ritmo atual': '5 months to go at your current pace', 'Faltam 8 meses no seu ritmo atual': '8 months to go at your current pace',
  'Streaming vence amanhã': 'Streaming is due tomorrow', 'Fatura do cartão fecha em 3 dias': 'Card statement closes in 3 days', 'Limite usado: 38%': 'Limit used: 38%',
  'Cartões, faturas e assinaturas sob controle, com aviso antes de vencer.': 'Cards, statements and subscriptions under control, with reminders before they’re due.',
  'Real, dólar, euro:': 'Real, dollar, euro:', 'cada moeda com o seu saldo.': 'each currency with its own balance.',
  'Saiba como está a sua': 'See how your', 'saúde financeira.': 'financial health is doing.', 'Relatórios em PDF': 'PDF reports',
  'Só você vê os seus dados.': 'Only you see your data.',
  'Conexão criptografada, senha protegida e nem a equipe do FinRossi lê as suas finanças.': 'Encrypted connection, protected password, and not even the FinRossi team reads your finances.',
  'Comece grátis': 'Start free', 'hoje.': 'today.', '30 dias de teste, sem cartão. No celular e no computador.': '30-day trial, no card needed. On your phone and computer.',
  'Criar minha conta grátis': 'Create my free account', 'Ver os planos': 'See the plans',
  'Pausar': 'Pause', 'Continuar': 'Continue', 'Assistir de novo': 'Watch again', 'Toque nas laterais para avançar ou voltar': 'Tap the sides to go forward or back', 'Cenas': 'Scenes',
}, [
  [/^Cena (\d+)$/, 'Scene $1'],
]);

// ═══ Gráfico em tela cheia — 30/11/2026 ═══
I18N_EN_ADD({
  'Ver em tela cheia': 'View full screen', 
}, []);

// ═══ Dashboard em outra moeda — 30/11/2026 ═══
I18N_EN_ADD({
  'Mostrando só os lançamentos em': 'Showing only transactions in', 'Voltar para': 'Back to',
}, []);

// ═══ Tabela de meses — 30/11/2026 ═══
I18N_EN_ADD({
  'Valores em': 'Values in', '. Toque num mês para ver o dashboard dele.': '. Tap a month to see its dashboard.', 
}, []);

// ═══ Barra de atalhos do celular — 30/11/2026 ═══
I18N_EN_ADD({
  'Investir': 'Invest', 'Renda': 'Income', 'Contas': 'Bills', 'Agenda': 'Calendar', 
}, []);
