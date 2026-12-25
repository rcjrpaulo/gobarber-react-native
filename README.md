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

## Outros comandos

```sh
yarn test         # testes (Jest)
yarn lint         # ESLint + Prettier
yarn typecheck    # TypeScript sem gerar arquivos
```

As fontes RobotoSlab ficam em `assets/fonts`. Se trocar alguma, rode
`npx react-native-asset` para copiar de novo para os projetos nativos.
