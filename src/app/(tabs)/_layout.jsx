import Navbar from "@/components/nav";
import { Tabs } from "expo-router/js-tabs";

export default function TabsLayout() {
	return (
		<Tabs
			tabBar={() => <Navbar />}
			screenOptions={{
				sceneStyle: { backgroundColor: "#3B3B40" },
				headerShown: false,
			}}
		>
			<Tabs.Screen name="index" options={{ title: "Home" }} />
			<Tabs.Screen name="browse" options={{ title: "Browse" }} />
			<Tabs.Screen name="map" options={{ title: "Map" }} />
			<Tabs.Screen name="friends" options={{ title: "Friends" }} />
			<Tabs.Screen name="profile" options={{ title: "Profile" }} />
		</Tabs>
	);
}
