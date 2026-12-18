export default {
  expo: {
    name: "AquaFarm",
    slug: "aqua-app",
    scheme: "aquafarm",
    version: "1.0.0",
    orientation: "portrait",
    userInterfaceStyle: "automatic",
    plugins: [
      "expo-router",
      "expo-font",
      [
        "expo-notifications",
        {
          icon: "./assets/icon.png",
          color: "#0b6e99",
          sounds: []
        }
      ]
    ],
    android: {
      package: "com.dong.aquaandroid",
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json",
      softwareKeyboardLayoutMode: "resize",
      adaptiveIcon: {
        backgroundColor: "#0b6e99"
      }
    },
    ios: {
      bundleIdentifier: "com.dong.aquaapp",
      infoPlist: {
        UIBackgroundModes: ["remote-notification"]
      }
    },
    extra: {
      eas: {
        projectId: "68e4393c-f0d0-4998-8056-1bbed41e2c4b"
      },
      router: {}
    }
  }
};