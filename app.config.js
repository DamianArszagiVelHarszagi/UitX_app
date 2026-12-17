// sleutels staan als secret op expo.dev, app.json kan geen env lezen
// google-services.json zit niet in git, eas geeft het pad via GOOGLE_SERVICES_JSON
export default ({ config }) => ({
	...config,
	android: {
		...config.android,
		googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json",
	},
	plugins: [
		...config.plugins,
		["react-native-maps", { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY }],
	],
});
