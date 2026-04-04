# Fluxo do Sistema \TACash\

Este arquivo serve como **mapa mental do projeto**, descrevendo tudo que construímos até o momento (backend + frontend) para que possamos nos orientar. Ele reflete o MVP do `contexto.md`.

## 1. Arquitetura e Organização
- **Banco de Dados (PostgreSQL no Supabase)**: Conectado e gerenciado através do **Prisma ORM**.
- **Backend (Node.js/Express)**: Responsável por gerenciar regras de negócios, calcular lógica financeira e interagir com o BD. Roda na porta 3333 localmente.
- **Frontend Web (React/Vite)**: Consome a API do Backend via chamadas HTTP (usando `axios` em `api.js`). Roda na porta 5173.

---

## 2. Tabelas e Responsabilidades Principais
- **User**: Guarda as credenciais, e-mail e futuramente o secret do 2FA.
- **FinancialProfile**: É a "Configuração Mensal" do usuário. Lá fica salva a meta de poupança (em %), meta de reserva de emergência, e a renda base. O sistema depende disto para fazer contas de limites.
- **Transaction**: Única fonte da verdade para o dinheiro. É dividida em tipo de **Entrada (income)** e **Saída (expense)** e possui uma categoria.

---

## 3. Fluxo de Uso e Telas (Frontend)
Quando o usuário entra no app:

1. **Login/Auth**: O usuário entra (ou se cadastra). O Backend gera um token JWT. O Frontend guarda o token em cache e utiliza o `AuthContext.jsx` para proteger as rotas, impedindo usuários não logados de ver a Dashboard.
2. **Perfil Financeiro (`ProfilePage`)**: É onde o usuário estipula as "regras do jogo" para ele. Ex: "Ganho R$ 5000, quero guardar 20%, e quero chegar numa reserva de R$ 10000".
3. **Transações (`TransactionsPage`)**: O usuário pode cadastrar e excluir transações manualmente. A página lê todas as transações cadastradas. Aqui estava o bug corrigido: datas informadas pelo input não tinham horário padrão e o fuso brasileiro jogava a data 3 horas para trás, correndo risco de cair no mês anterior.
4. **Dashboard (`DashboardPage`)**: É o "Cérebro" da interface.

### Como a Lógica Matemática da Dashboard funciona:
O `dashboard.controller.js` faz as seguintes contas para montar a tela limpa:

- **Saldo Atual (`balance`)**: Olha o **Histórico Completo (all-time)** do usuário e soma tudo que entrou, subtraindo tudo que saiu.
- **Entradas e Saídas do Mês**: Olha apenas para os dias 01 ao dia 30/31 do **Mês Atual** na tabela de transações.
- **Disponível para Gastar (`freeToSpend`)**: Pega a Renda Informada no Perfil menos a Meta de % de poupança (gerando o Limite Mensal), e desconta as despesas *já gastas no mês atual*.

### Fluxo de Alertas Inteligentes (Cor do Cabeçalho e Dicas):
- **VERMELHO (Risco)**: As Saídas do Mês ultrapassaram o Limite de Gastos do mês.
- **AMARELO (Atenção)**: O Limite chegou em 85% e a meta de Reserva de Emergência ainda não está em 50%.
- **VERDE (Ótimo / Guardar)**: O mês está virando no positivo, e o usuário ainda não fechou toda a sua meta de emergência estabelecida.
- **ROXO (Investir)**: O Saldo do mês está positivo, E a meta completa da reserva de emergência já foi declarada como "atingida".

---

## 4. O Sistema em Ação (Próximos Passos)
Sempre olharemos para o `contexto.md` (A Planta da Casa) e usaremos o `fluxo.md` (Como a Casa está montada agora) para criar o restante do MVP.
Próximos alvos com base nisso:
- Criação e validação do 2FA.
- Leitura e processamento de arquivos CSV (extratos bancários).
- Gráficos visuais (quando necessário).
