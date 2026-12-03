import { Image } from "expo-image";
import { StyleSheet } from "react-native";

const pins = {
	event_green: require("@/assets/icons/pin_event_green.svg"),
	event_grey: require("@/assets/icons/pin_event_grey.svg"),
	friend_green: require("@/assets/icons/pin_friend_green.svg"),
	friend_grey: require("@/assets/icons/pin_friend_grey.svg"),
};

export default function MapPin({ friend, grey }) {
	const name = `${friend ? "friend" : "event"}_${grey ? "grey" : "green"}`;
	return <Image source={pins[name]} style={styles.pin} contentFit="contain" />;
}

const styles = StyleSheet.create({
	pin: {
		width: 32,
		height: 45,
	},
});
