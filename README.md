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
