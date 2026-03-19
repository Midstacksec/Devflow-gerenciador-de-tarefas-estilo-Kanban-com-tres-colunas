
![Demo](assets/devflow.png)

Criei essa aplicação para que eu possa gerenciar tarefas no formato Kanban.

O projeto foi construído sem uso de frameworks, com o objetivo de demonstrar domínio das APIs nativas do Node.js e manipulação direta do DOM no frontend.

---

A aplicação permite criar, visualizar, mover e remover tarefas entre três colunas:

- A Fazer
- Em Progresso
- Concluído

Os dados são persistidos localmente em um arquivo JSON.

---

## O que eu usei?

- Node.js
- JavaScript
- HTML5
- CSS3

---

## Screenshot

![Preview](assets/testedevflow.png)

---


O backend utiliza o módulo nativo `http` do Node.js para criação do servidor e roteamento manual das requisições.

A persistência é feita via arquivo JSON utilizando o módulo `fs`.

O frontend é uma SPA simples que consome a API via Fetch e renderiza o estado completo do board a cada atualização.

---

Quais são as funcionalidades?

- Criação de tarefas
- Atualização de tarefas (incluindo movimentação entre colunas)
- Exclusão de tarefas
- Busca em tempo real
- Drag and drop nativo (HTML5 API)
- Persistência local em arquivo

---

## API

### GET /api/board
Retorna o estado completo do board

### POST /api/tasks
Cria uma nova tarefa

### PUT /api/tasks/:id
Atualiza ou move uma tarefa

### DELETE /api/tasks/:id
Remove uma tarefa

---

Bora rodar o projeto?
```bash
node server.js
```

Acesse http://localhost:3000
