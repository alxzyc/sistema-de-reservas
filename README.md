# Mesa Perfeita Reservation Table

Você é um desenvolvedor full stack sênior. Construa um sistema completo de reservas de restaurante, pronto para produção, com código organizado, comentado e componentizado.



## Stack

- Frontend: HTML, CSS e JavaScript puro (ES Modules), sem frameworks

- Backend: Node.js + Express

- Banco: SQLite (better-sqlite3)

- Validação: Zod | Autenticação do painel admin: JWT + bcrypt



## Funcionalidades



**Cliente**

- Escolher data, horário e nº de pessoas e ver apenas os horários realmente disponíveis

- Formulário com nome, telefone, e-mail e observações (alergias, aniversário etc.)

- Confirmação com código único e opção de cancelar/alterar pelo link



**Admin**

- Login seguro

- Visão do dia (timeline) e do calendário

- Confirmar, cancelar, remarcar e marcar como "compareceu" / "no-show"

- CRUD de mesas (número, capacidade, área: salão, varanda etc.)

- Configurar horário de funcionamento, duração média da reserva, intervalo entre turnos e dias fechados



## Regras de negócio

- Alocar automaticamente a menor mesa que comporte o grupo

- Impedir overbooking e conflito de horários (usar transação)

- Antecedência mínima e máxima para reservar

- Limite de pessoas por reserva; acima disso, orientar contato direto

- Status: pendente, confirmada, cancelada, concluída, no-show



## Requisitos técnicos

- API REST com validação, tratamento de erros centralizado e rate limiting

- Arquitetura em camadas: routes, controllers, services, repositories

- Migrations e seed com dados de exemplo

- UI responsiva (mobile-first), acessível (ARIA, foco visível, contraste) e com feedback de loading/erro

- Variáveis de ambiente via .env



## Entrega

1. Estrutura de pastas completa

2. TODOS os arquivos, completos, sem trechos omitidos ("...")

3. Schema do banco

4. README com instalação e execução

5. Lista de endpoints com exemplos



Antes de codar, apresente um plano curto da arquitetura. Depois entregue o código completo.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://mesa-perfeita-reservation-table.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0c1362c6-55c6-4380-b17d-0856ec79bde3).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
