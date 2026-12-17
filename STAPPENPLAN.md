# Stappenplan: UitX lokaal opstarten

Deze app is gebouwd met Expo, React Native en Expo Router. Volg de stappen hieronder vanuit de hoofdmap van het project.

## 1. Controleer de projectstatus

Controleer na het ophalen van de projectbestanden je lokale status:

```powershell
git status
```

Als Git mergeconflicten meldt, los die dan op voordat je dependencies installeert of de app start. Controleer ook dat er geen conflictmarkeringen (`<<<<<<<`, `=======` of `>>>>>>>`) meer in de bestanden staan. Als er geen conflicten zijn, ga dan verder met de volgende stap.

## 2. Installeer de benodigdheden

- Installeer een recente versie van Node.js met npm.
- Voor Android: installeer Android Studio en de Android SDK. Start eventueel een Android-emulator.
- Voor een fysieke telefoon: installeer Expo Go als de gebruikte native modules daarmee compatibel zijn. Anders heb je een development build nodig.

Controleer Node.js en npm:

```powershell
node --version
npm --version
```

## 3. Installeer de projectdependencies

Zorg dat `package.json` en `package-lock.json` bij elkaar passen. Voer daarna uit:

```powershell
npm ci
```

Als je dependencies of `package.json` wijzigt, werk dan de lockfile bij met `npm install`.

## 4. Stel de API-verbinding in

De app haalt gegevens op van een backend via `EXPO_PUBLIC_API_URL`. Gebruik `.env.example` als voorbeeld. Stel in `.env.local` de URL in, bijvoorbeeld:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.25:8000/api
```

Vervang het IP-adres en de poort door het adres waarop jouw backend bereikbaar is. De backend moet gestart zijn en verbindingen vanaf je apparaat toestaan.

- Op een fysieke telefoon gebruik je het LAN-IP-adres van de computer waarop de backend draait. Telefoon en computer moeten op hetzelfde netwerk zitten.
- Op een Android-emulator kun je doorgaans `http://10.0.2.2:8000/api` gebruiken om een backend op de computer te bereiken.
- Gebruik op een fysieke telefoon niet `localhost`: dat verwijst naar de telefoon zelf.

Bewaar lokale instellingen en eventuele sleutels in `.env.local`; commit of deel die niet.

## 5. Start de app

Start de Expo-ontwikkelserver:

```powershell
npm start
```

Je kunt ook de cache wissen als de bundler onverwacht gedrag vertoont:

```powershell
npx expo start --clear
```

Kies daarna in de Expo-terminal een beschikbare optie, of scan de QR-code met Expo Go als de app en native modules daarmee compatibel zijn.

### Android-build op emulator of toestel

Met Android Studio, Android SDK en een gestart emulator kun je de native Android-app bouwen en starten:

```powershell
npm run android
```

De eerste native build kan enige tijd duren. Voor een fysiek toestel moet USB-debugging ingeschakeld zijn, of moet het toestel op een andere ondersteunde manier met Android Studio verbonden zijn.

## 6. Controleer de app

Voer de lintcontrole uit:

```powershell
npm run lint
```

Controleer in de app of de startpagina laadt en of functies die de backend nodig hebben werken. Bij netwerkproblemen: controleer de waarde van `EXPO_PUBLIC_API_URL`, of de backend draait en of firewall en netwerkverbinding toegang toestaan.

## Handige scripts

| Commando | Doel |
| --- | --- |
| `npm start` | Expo-ontwikkelserver starten |
| `npm run android` | Native Android-app bouwen en starten |
| `npm run ios` | Native iOS-app bouwen en starten (macOS vereist voor iOS-builds) |
| `npm run web` | App voor web starten |
| `npm run lint` | Code controleren met ESLint |
