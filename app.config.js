// sleutel staat als secret op expo.dev, app.json kan geen env lezen
export default ({ config }) => ({
	...config,
	plugins: [
		...config.plugins,
		["react-native-maps", { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY }],
	],
});
