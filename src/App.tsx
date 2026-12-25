import "react-native-gesture-handler";

import React from "react";
import { StatusBar } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { AppProvider } from "./hooks";

import Routes from "./routes";

const App: React.FC = () => (
  <SafeAreaProvider>
    <StatusBar barStyle="light-content" />
    <AppProvider>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#312e38" }}>
        <NavigationContainer>
          <Routes />
        </NavigationContainer>
      </GestureHandlerRootView>
    </AppProvider>
  </SafeAreaProvider>
);

export default App;
