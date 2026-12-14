UitX app 

Voor Studio Multi moeten we in groep een app maken voor Publiq/UitX

## Sources:
- UseFocusEffect in index.jsx: https://medium.com/dev-stream/optimizing-screen-behavior-with-usefocuseffect-in-react-native-00e25ad6c4d9
- Swipe logica in swipecard.jsx: gebasseerd op een referentie uit een andere repo: Van 'Yei Linux' https://github.com/Yei-Linux/dating-app
- Splash screen in _layout.jsx: https://dev.to/yhoungbrown/splash-screen-and-app-icon-in-react-native-get-it-done-right-3a7h
- Expo navigation in _layout.jsx: https://docs.expo.dev/router/basics/navigation-layouts/
- Beschermde routes (Tabs.Protected) in _layout. SX: https://docs.expo.dev/router/advanced/protected/
- Prijs-slider in filters.jsx: https://github.com/callstack/react-native-slider
- Locatie van de gsm in filters.jsx en map.jsx: https://docs.expo.dev/versions/latest/sdk/location/
- Kaart en pins in map.jsx: https://docs.expo.dev/versions/latest/sdk/map-view/ en https://github.com/react-native-maps/react-native-maps/blob/master/docs/marker.md
- Afstand tussen 2 punten (haversine) in map.jsx en EventController.php: https://en.wikipedia.org/wiki/Haversine_formula
- UiTID login met PKCE: https://docs.publiq.be/docs/authentication/methods/user-access-token
- Test- en productieservers van UiTID: https://github.com/cultuurnet/apidocs/blob/main/projects/authentication/docs/environments.md
- Login in een Expo-app: https://docs.expo.dev/guides/authentication/ en https://docs.expo.dev/versions/latest/sdk/auth-session/
- Firewall-regel voor poort 8000 (gsm naar laptop): https://learn.microsoft.com/en-us/powershell/module/netsecurity/new-netfirewallrule
- Inspiratie voor de soort animaties: https://makeitanimated.dev/
- Gebaren klaarzetten (GestureHandlerRootView) in _layout.jsx: https://docs.swmansion.com/react-native-gesture-handler/docs/fundamentals/installation
- Swipe op Home (usePanGesture en GestureDetector) in swipecard.jsx: https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-pan-gesture en https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/gesture-detector
- Animaties (shared values, animated styles) in swipecard.jsx, ui.jsx, nav.jsx en map.jsx: https://docs.swmansion.com/react-native-reanimated/docs/core/useSharedValue en https://docs.swmansion.com/react-native-reanimated/docs/core/useAnimatedStyle
- Draaien en vervagen tijdens de swipe (interpolate) in swipecard.jsx: https://docs.swmansion.com/react-native-reanimated/docs/utilities/interpolate
- Kaarten en rijen die zacht verschijnen en verdwijnen (FadeInDown, FadeOut): https://docs.swmansion.com/react-native-reanimated/docs/layout-animations/entering-exiting-animations
- Rijen die opschuiven als er een weggaat (LinearTransition): https://docs.swmansion.com/react-native-reanimated/docs/layout-animations/layout-transitions


De app gebruikt `EXPO_PUBLIC_API_URL`, bijvoorbeeld `http://10.38.90.174:8000/api`. Alle JSON-requests sturen standaard deze headers:

```http
Accept: application/json
Content-Type: application/json
```

Voor beveiligde routes: `Authorization: Bearer <Sanctum-token>`.



## Mail van Publiq IT
- Client id aanvragen: https://platform.publiq.be/nl
- Gebruiksvoorwaarden (limiet van 60.000 requests per dag): https://www.publiq.be/projecten/publiq-platform/gebruiksvoorwaarden
- Search API, header X-Client-Id (UitdatabankService.php): https://docs.publiq.be/docs/uitdatabank/search-api/getting-started
- embed=true (UitdatabankService.php): https://docs.publiq.be/docs/uitdatabank/search-api/embedding
- Alleen events met foto, q=mediaObjectsCount:[1 TO *] (UitdatabankService.php): https://github.com/cultuurnet/apidocs/blob/main/projects/uitdatabank/docs/search-api/advanced/advanced-queries.md
- Sorteren met sort[availableTo]=asc (UitdatabankService.php): https://github.com/cultuurnet/apidocs/blob/main/projects/uitdatabank/docs/search-api/sorting.md
- Filter coordinates en distance (EventController.php en filters.jsx): https://github.com/cultuurnet/apidocs/blob/main/projects/uitdatabank/docs/search-api/filters/location.md
- Prijzen (priceInfo) in src/lib/events.js: https://docs.publiq.be/docs/uitdatabank/entry-api/shared/price-info
- Foto's schalen (photoUrl) in src/lib/events.js: https://docs.publiq.be/docs/uitdatabank/search-api/resizing-images
- Backend: geen events zonder foto (global scope en JSON-kolom) in EventCache.php: https://laravel.com/docs/13.x/eloquent#global-scopes en https://laravel.com/docs/13.x/queries#json-where-clauses
- Backend: controle van coordinates en distance (EventController.php): https://laravel.com/docs/13.x/validation#rule-regex en https://laravel.com/docs/13.x/validation#rule-required-with
- Backend: UiTdatabank nabootsen in tests (Http::fake): https://laravel.com/docs/13.x/http-client#testing

## AI gebruikt voor:
- Zorgen dat twee keer snel tikken in het profiel klopt met de backend
- Juiste melding tonen bij een fout e-mailadres tijdens het registreren
- Foto's als `File` versturen omdat Expo fetch geen URI aankan
- De branch `kleine-fixes` mergen in `test-qr-stad-wiggles-splash`
- Kaartkaartjes onderaan boven de navbar tonen, ook op Android met drie knoppen
- Onderaan de feed rekening houden met Android-knoppen
- De bewaarde marker buiten de kaart plaatsen, direct in de hoek
- Geen `00:00` tonen bij events die een hele dag of meerdere dagen duren
- De eindtijd in Belgische tijd tonen in plaats van UTC
- In een leeg categoriescherm niet meer vragen om filters te wissen
- "Alle datums" niet meer als filter laten meetellen
- `loadEvents` de loading-status laten beheren, los van `loadMore`
- Het splashscreen pas verbergen nadat het token is gelezen
- Fontfouten niet meer negeren zodat het splashscreen niet blijft hangen
- Dubbele navigatie naar login bij uitloggen voorkomen
- Een catch toevoegen rond de meldingencheck in settings
- Alleen de switch uitschakelen om dubbeltikken tegen te houden
- Alertknoppen voor instellingen maar een keer tonen
- Alleen komende events tonen bij upcoming
- De navbar boven de Android-knoppen tonen met de safe area
- Het toetsenbord ook op Android tonen in het paneel
- Dubbele navigatie naar login voorkomen en seed-fouten alleen bij 404 behandelen
- Een timeout toevoegen aan fetch
- Push-tokenfouten niet meer inslikken
- De locatie behouden bij het toepassen van filters
- Een spinner tonen bij opnieuw proberen
- De feed op dezelfde kaart houden na terugkeren uit details
- Hartjes correct tonen na terugkeren
- Feedfouten onderaan tonen in plaats van "alles gezien"
- De kalender op de huidige maand laten starten
- Een lintwaarschuwing oplossen
- De vriendenlijst herladen na het accepteren van een verzoek
- Het verzoek verwijderen bij een 404
- Voorkomen dat er een knop in een knop zit bij add friend
- Een 409 correct afhandelen bij het toevoegen van een vriend
- Opnieuw zoeken naar add friend wanneer je terugkomt
- Vrienden op de kaart laden bij focus en dubbele laadlussen voorkomen
- Locatietoegang pas uitschakelen als de gebruiker expliciet weigert
- HTML-codes zoals `&euml;` in beschrijvingen correct weergeven
- De swipepositie maar een keer lezen
- De detailanimatie en terugknop verbeteren
- Fouten bij meldingen afhandelen
- Geen push-token aanvragen in Expo Go
- Dubbele events op Home voorkomen
- Badges rechtsboven plaatsen en `absoluteFillObject` verwijderen
- Een terugpijl toevoegen bij de standaardstad
- Dubbele events op de kaart voorkomen
- Dubbele events op volgende pagina's voorkomen
- De settings-animatie en terugknop verbeteren
- Foto's weer zichtbaar maken in kaarten
- De push-token als object versturen
- Eerst uitloggen bij de backend
- De AsyncStorage-versie voor SDK 58 instellen
- Dubbele ruimte boven de header verwijderen
- Een crash op Home tijdens het laden oplossen
- Layout en package na het mergen corrigeren
- De navbarstijl voor `Link asChild` aanpassen

