# GoBarber — app mobile (React Native)

App mobile do GoBarber, projeto do bootcamp GoStack da Rocketseat feito em 2020.
Tem as telas de login, cadastro e um dashboard simples protegido por autenticação.
O projeto foi atualizado em dezembro de 2026 para as versões atuais das bibliotecas,
sem mudar as funcionalidades.

O nome interno do app continua `sovai` (Android `com.sovai`, iOS
`org.reactjs.native.example.sovai`).

## Stack atual

- React Native 0.89 (Nova Arquitetura, Hermes) + React 19 + TypeScript 6
- React Navigation 7 (`@react-navigation/stack`)
- styled-components 6
- Unform 2 + Yup 1 (formulários e validação)
- Axios 1
- AsyncStorage 3 (`@react-native-async-storage/async-storage`)
- `@react-native-vector-icons/feather` (ícones)
- Jest 30 + React Native Testing Library, ESLint 9 + Prettier 3

## Requisitos

- Node 22.13 ou mais novo (testado com Node 24) e Yarn 1.22
- Android: JDK 17, Android SDK 37, build-tools 37.0.0 e NDK 28.2.13676358
- iOS: Xcode atual (o projeto usa iOS 15.1 como mínimo)
- A API do GoBarber (backend em Node) rodando na porta 3333

## Como rodar

```sh
yarn install
yarn start        # Metro
yarn android      # em outro terminal, com emulador aberto ou aparelho conectado
```

O endereço da API fica em `src/services/api.ts`. O valor atual (`http://10.0.2.2:3333`)
é o endereço da máquina vista de dentro do emulador Android. Em aparelho físico ou
no iOS, troque pelo IP da máquina ou por `http://localhost:3333`.

### iOS

O React Native 0.89 liga as dependências nativas com Swift Package Manager.
Na primeira vez, e sempre que entrar ou sair uma biblioteca nativa:

```sh
npx react-native spm add --deintegrate
yarn ios
```

Quem preferir CocoaPods pode usar o `Podfile` que está em `ios/`
(`bundle install && cd ios && bundle exec pod install`).

## Regras de negócio

O que o app faz hoje, com o arquivo onde cada regra está.

### Sessão (`src/hooks/auth.tsx`)

- **Login**: o app envia e-mail e senha para `POST /sessions`. A API responde com
  `token` e `user`. Os dois são guardados no aparelho, nas chaves `@GoBarber:token`
  e `@GoBarber:user`, e a pessoa passa a estar logada.
- **Login recusado**: se a API devolve erro, nada é guardado e ninguém fica logado.
- **Abrir o app**: o app lê as duas chaves do aparelho. Só volta logado se as duas
  existirem; com só uma delas, abre deslogado. Enquanto lê, fica em "carregando".
- **Sair**: apaga as duas chaves do aparelho e desloga.
- `useAuth` só funciona dentro do `AuthProvider`; fora dele dá erro.

### Navegação (`src/routes`)

- Enquanto a sessão está sendo lida, aparece só o indicador de carregamento.
- Sem usuário logado, existem só as telas de login e cadastro (`auth.routes.tsx`).
- Com usuário logado, existe só o dashboard (`app.routes.tsx`).
- A troca é automática: logou, vai para o dashboard; saiu, volta para o login.

### Login (`src/pages/SignIn`)

- E-mail é obrigatório e precisa ter formato de e-mail. Senha é obrigatória.
- Todos os campos são validados de uma vez. Campo com erro fica com a borda
  vermelha e a API não é chamada. (As mensagens de erro existem no código, mas a
  tela ainda não mostra o texto, só a borda.)
- Se a API recusa o login, aparece o alerta "Erro na autenticação" e a pessoa
  continua na tela de login.
- A tecla "avançar" do e-mail leva para a senha; a tecla "enviar" da senha faz o login.
- "Criar uma conta" abre o cadastro. "Esqueci minha senha" ainda não faz nada.

### Cadastro (`src/pages/SignUp`)

- Nome é obrigatório. E-mail é obrigatório e precisa ter formato de e-mail.
  Senha precisa ter no mínimo 6 caracteres.
- Com tudo certo, o app envia nome, e-mail e senha para `POST /users`, mostra o
  alerta "Cadastrado realizado com sucesso!" e volta para o login. Cadastrar não
  loga: a pessoa ainda precisa fazer o login.
- Se a API recusa, aparece um alerta de erro e a pessoa continua no cadastro.
- "Voltar para logon" volta para o login sem cadastrar.

### Dashboard (`src/pages/Dashboard`)

- Só aparece para quem está logado. Tem o botão "sair", que encerra a sessão.

### Campo de texto (`src/components/Input`)

- Borda vermelha quando o campo tem erro; laranja quando está com foco (o foco
  ganha do erro); escura nos outros casos.
- O ícone fica laranja com foco ou quando o campo está preenchido; senão, cinza.

### API (`src/services/api.ts`)

- Todas as chamadas vão para `http://10.0.2.2:3333`.

## Testes

```sh
yarn test
```

Roda o Jest com cobertura. Os testes usam React Native Testing Library, uma API
falsa no lugar da rede e módulos nativos simulados; não precisam de emulador.
A suíte roda duas vezes, como iOS e como Android, porque o layout das telas de
login e cadastro muda entre as plataformas.

O comando **falha se a cobertura ficar abaixo de 99%** em linhas, funções,
ramos ou instruções do código em `src/` (configurado em `jest.config.js`).
Ficam fora da conta só os arquivos de declaração de tipos (`*.d.ts`).

## Outros comandos

```sh
yarn lint         # ESLint + Prettier
yarn typecheck    # TypeScript sem gerar arquivos
```

As fontes RobotoSlab ficam em `assets/fonts`. Se trocar alguma, rode
`npx react-native-asset` para copiar de novo para os projetos nativos.
