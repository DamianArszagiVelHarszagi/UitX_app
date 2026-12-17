import { Image } from "expo-image";
import { StyleSheet } from "react-native";

const pins = {
	event: require("@/assets/icons/pin_event.svg"),
	event_selected: require("@/assets/icons/pin_event_selected.svg"),
	friend: require("@/assets/icons/pin_friend.svg"),
	friend_selected: require("@/assets/icons/pin_friend_selected.svg"),
};

export default function MapPin({ friend, selected }) {
	const name = `${friend ? "friend" : "event"}${selected ? "_selected" : ""}`;
	return <Image source={pins[name]} style={styles.pin} contentFit="contain" />;
}

const styles = StyleSheet.create({
	pin: {
		width: 32,
		height: 45,
	},
});
