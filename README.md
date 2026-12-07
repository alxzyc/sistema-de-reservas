# 🍽️ Mesa Perfeita

**Sistema inteligente de gerenciamento de reservas para restaurantes.**

O Mesa Perfeita é uma aplicação web desenvolvida para simplificar e modernizar o processo de reservas em restaurantes. A plataforma permite que clientes consultem horários disponíveis, realizem reservas e gerenciem seus agendamentos de maneira simples e intuitiva, enquanto os administradores possuem ferramentas para controlar a disponibilidade, organizar mesas e acompanhar todas as reservas em um único lugar.

O projeto foi desenvolvido com foco em automação, organização operacional, experiência do usuário e prevenção de conflitos de agendamento.

🔗 **Demonstração:** [Acessar Mesa Perfeita](https://mesaperfeita.vercel.app/)

---

## ✨ Funcionalidades

### 👤 Área do cliente

Uma experiência simples e intuitiva para realizar reservas sem precisar entrar em contato diretamente com o restaurante.

- **Consulta de disponibilidade:** visualização dos horários realmente disponíveis de acordo com a data e o número de pessoas.
- **Reserva online:** formulário para informar nome, telefone, e-mail e observações.
- **Seleção de pessoas:** escolha da quantidade de convidados por reserva.
- **Confirmação automática:** geração de um código único para identificação da reserva.
- **Gerenciamento de reservas:** possibilidade de consultar, alterar ou cancelar uma reserva por meio de um link individual.
- **Observações especiais:** campo para informar alergias, aniversários e outras solicitações.

### 🔐 Painel administrativo

Um ambiente dedicado à gestão completa das operações do restaurante.

- **Autenticação segura:** acesso administrativo protegido por JWT e bcrypt.
- **Dashboard:** visão geral das reservas e da operação.
- **Timeline diária:** acompanhamento visual dos horários e reservas do dia.
- **Calendário:** visualização e organização dos agendamentos por data.
- **Gerenciamento de reservas:** confirmar, cancelar, remarcar e atualizar o status dos clientes.
- **Controle de presença:** identificação de reservas concluídas e clientes que não compareceram.
- **Gerenciamento de mesas:** cadastro, edição e remoção de mesas, incluindo capacidade e localização.
- **Configurações operacionais:** personalização dos horários de funcionamento, duração das reservas, intervalos entre turnos e dias de fechamento.

---

## ⚙️ Regras de negócio

O sistema utiliza regras automatizadas para manter a organização das reservas e evitar conflitos operacionais.

| Regra | Descrição |
|---|---|
| Alocação inteligente | Seleciona automaticamente a menor mesa capaz de acomodar o grupo. |
| Disponibilidade real | Considera a capacidade das mesas e os horários já reservados. |
| Prevenção de conflitos | Impede reservas simultâneas incompatíveis por meio de transações no banco de dados. |
| Antecedência | Permite configurar limites mínimos e máximos para reservas. |
| Limite de convidados | Define a quantidade máxima de pessoas por reserva. |
| Horários especiais | Respeita dias fechados e horários de funcionamento. |
| Controle de status | Mantém o histórico operacional de cada reserva. |

### Estados de uma reserva

- `pendente`: reserva aguardando confirmação.
- `confirmada`: reserva aceita pelo restaurante.
- `cancelada`: reserva cancelada.
- `concluída`: cliente compareceu e a reserva foi finalizada.
- `no-show`: cliente não compareceu.

---

## 🛠️ Tecnologias utilizadas

O projeto utiliza uma arquitetura baseada em tecnologias leves e eficientes, priorizando desempenho, organização e facilidade de manutenção.

### Frontend
- HTML5
- CSS3
- JavaScript (ES Modules)
- Design responsivo (Mobile First)

### Backend
- Node.js
- Express.js
- API REST
- Zod para validação de dados
- JWT para autenticação
- bcrypt para proteção de senhas

### Banco de dados
- SQLite
- better-sqlite3
- Migrations e Seed

### Ferramentas e infraestrutura
- Git e GitHub
- npm
- Variáveis de ambiente com dotenv

---

## 🏗️ Arquitetura do projeto

O backend segue uma arquitetura em camadas, separando responsabilidades para facilitar a manutenção, os testes e a evolução da aplicação.

```text
mesa-perfeita/
│
├── public/
│   ├── css/
│   ├── js/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   └── index.html
│
├── src/
│   ├── config/
│   ├── controllers/
│   ├── database/
│   │   ├── migrations/
│   │   └── seeds/
│   ├── middlewares/
│   ├── repositories/
│   ├── routes/
│   ├── services/
│   ├── validators/
│   └── app.js
│
├── .env.example
├── .gitignore
├── package.json
├── server.js
└── README.md
```

**Responsabilidade das camadas:**

- `routes`: definição dos endpoints da API.
- `controllers`: gerenciamento das requisições e respostas HTTP.
- `services`: implementação das regras de negócio.
- `repositories`: comunicação e operações com o banco de dados.
- `middlewares`: autenticação, segurança e tratamento de requisições.
- `validators`: validação dos dados recebidos.
- `database`: conexão, migrations e dados iniciais.
- `public`: interface e recursos do frontend.

---

## 🚀 Instalação e execução

### Pré-requisitos

- Node.js (versão LTS recomendada).
- npm.
- Git.

### 1. Clonar o repositório

```bash
git clone <repository-url>
cd mesa-perfeita
```

### 2. Instalar as dependências

```bash
npm install
```

### 3. Configurar as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto, utilizando `.env.example` como referência.

```env
PORT=3000
NODE_ENV=development
DATABASE_PATH=./database.sqlite
JWT_SECRET=sua_chave_secreta
JWT_EXPIRES_IN=1d
```

Utilize uma chave JWT forte e mantenha o arquivo `.env` fora do controle de versão.

### 4. Executar migrations e seeds

```bash
npm run migrate
npm run seed
```

### 5. Iniciar a aplicação

```bash
npm run dev
```

A aplicação estará disponível em:

```text
http://localhost:3000
```

> Os comandos de migration, seed e desenvolvimento dependem dos scripts definidos no `package.json`.

---

## 📡 API REST

A API é organizada por recursos, com validação de entradas, autenticação quando necessária e respostas padronizadas.

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/api/availability` | Consultar horários disponíveis |
| POST | `/api/reservations` | Criar uma reserva |
| GET | `/api/reservations/:code` | Consultar uma reserva |
| PATCH | `/api/reservations/:code` | Alterar uma reserva |
| DELETE | `/api/reservations/:code` | Cancelar uma reserva |
| POST | `/api/admin/login` | Autenticação administrativa |
| GET | `/api/admin/reservations` | Listar reservas |
| PATCH | `/api/admin/reservations/:id` | Atualizar uma reserva |
| GET | `/api/admin/tables` | Listar mesas |
| POST | `/api/admin/tables` | Cadastrar mesa |
| PATCH | `/api/admin/tables/:id` | Atualizar mesa |
| DELETE | `/api/admin/tables/:id` | Remover mesa |
| GET | `/api/admin/settings` | Consultar configurações |
| PUT | `/api/admin/settings` | Atualizar configurações |

### Exemplo de criação de reserva

**Requisição:**

```http
POST /api/reservations
Content-Type: application/json
```

```json
{
  "name": "João Silva",
  "phone": "62999999999",
  "email": "joao@email.com",
  "date": "2026-12-15",
  "time": "19:30",
  "guests": 4,
  "notes": "Mesa próxima à janela, se possível."
}
```

**Resposta ilustrativa:**

```json
{
  "success": true,
  "reservation": {
    "code": "MP-A82F91",
    "status": "pendente",
    "date": "2026-12-15",
    "time": "19:30",
    "guests": 4
  }
}
```

---

## 🔒 Segurança e confiabilidade

O Mesa Perfeita considera aspectos importantes para aplicações que lidam com agendamentos e informações de clientes:

- Senhas protegidas com bcrypt.
- Autenticação administrativa baseada em JWT.
- Validação de entradas utilizando Zod.
- Rate limiting para reduzir abusos na API.
- Tratamento centralizado de erros.
- Transações no SQLite para operações críticas.
- Proteção contra conflitos de reservas.
- Separação entre rotas públicas e administrativas.

---

## 🎯 Objetivos do projeto

O Mesa Perfeita foi idealizado para demonstrar como uma aplicação web pode automatizar processos tradicionalmente realizados de forma manual.

Seus principais objetivos são:

- Reduzir o trabalho manual no gerenciamento de reservas.
- Melhorar a experiência de clientes e administradores.
- Evitar conflitos de horários e alocação de mesas.
- Centralizar informações operacionais.
- Oferecer uma estrutura escalável e de fácil manutenção.

---

## 📌 Status do projeto

**Mesa Perfeita** é um projeto de desenvolvimento web com foco em gerenciamento de reservas e automação de processos.

🔗 **Aplicação:** [Mesa Perfeita](https://mesaperfeita.vercel.app/)


---

<p align="center">
  Desenvolvido com dedicação e tecnologia. 🍽️
</p>
