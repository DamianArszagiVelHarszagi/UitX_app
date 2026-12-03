import { useState } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { AvatarStack, Chip, Tag } from "@/components/ui";
import { photoUrl } from "@/lib/events";

export default function SwipeCard({ event, onSwipe }) {
	const router = useRouter();
	const [swipe] = useState(() => new Animated.ValueXY());

	function springBack() {
		Animated.spring(swipe, {
			toValue: { x: 0, y: 0 },
			friction: 5,
			useNativeDriver: true,
		}).start();
	}
	const panResponder = PanResponder.create({
			onMoveShouldSetPanResponder: (_, g) =>
				Math.abs(g.dx) > Math.abs(g.dy) && Math.abs(g.dx) > 10,
			onPanResponderMove: (_, g) => swipe.setValue({ x: g.dx, y: 0 }),
			onPanResponderTerminationRequest: () => false,
			onPanResponderTerminate: () => springBack(),
			onPanResponderRelease: (_, g) => {
				const direction = Math.sign(g.dx);
				if (Math.abs(g.dx) > 100) {
					Animated.timing(swipe, {
						toValue: { x: direction * 500, y: 0 },
						duration: 300,
						useNativeDriver: true,
					}).start(() => onSwipe(direction > 0 ? "join" : "save"));
					return;
				}
				springBack();
			},
	});

	const rotate = swipe.x.interpolate({
		inputRange: [-100, 0, 100],
		outputRange: ["-10deg", "0deg", "10deg"],
	});

	const place = [event.place, event.city].filter(Boolean).join(", ");

	return (
		<Animated.View
			style={[
				styles.card,
				{ transform: [{ translateX: swipe.x }, { rotate }] },
			]}
			{...panResponder.panHandlers}
		>
			<View style={styles.photoBox}>
				<Image source={event.photo ? { uri: photoUrl(event.photo, 1080, 1920) } : null} style={styles.photo} contentFit="cover" />
				{event.category ? <Tag label={event.category} style={styles.tag} /> : null}
			</View>
			<View style={styles.info}>
				<Text style={styles.title} numberOfLines={2}>{event.title}</Text>
				<View style={styles.row}>
					<View style={styles.chips}>
						{event.dateText ? <Chip label={event.dateText} /> : null}
						{event.startTime ? <Chip label={event.startTime} /> : null}
						{place ? <Chip label={place} /> : null}
					</View>
					<AvatarStack uris={event.friendsGoing.map((f) => f.avatar)} size={56} />
				</View>
				<Pressable style={styles.arrow} onPress={() => router.push(`/event/${event.id}`)}>
					<Ionicons name="chevron-up" size={24} color="#ddd" style={styles.arrowTop} />
					<Ionicons name="chevron-up" size={24} color="#ddd" />
				</Pressable>
				{event.organizer ? <Text style={styles.organizer}>Door {event.organizer}</Text> : null}
			</View>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	card: {
		width: "100%",
		maxWidth: 450,
		flex: 1,
		backgroundColor: "#340C7F",
		borderRadius: 20,
		overflow: "hidden",
		boxShadow: "0 0 30px 5px rgba(255, 255, 255, 0.5)",
	},
	photoBox: {
		flex: 1,
	},
	photo: {
		flex: 1,
		backgroundColor: "#ddd",
	},
	tag: {
		position: "absolute",
		left: 24,
		bottom: 16,
	},
	info: {
		padding: 24,
		gap: 12,
	},
	title: {
		color: "#fff",
		fontSize: 22,
		fontWeight: "600",
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 8,
	},
	chips: {
		flex: 1,
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 8,
	},
	arrow: {
		alignItems: "center",
		padding: 4,
	},
	arrowTop: {
		marginBottom: -14,
	},
	organizer: {
		color: "#fff",
		fontSize: 14,
	},
});
