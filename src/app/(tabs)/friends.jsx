import { Ionicons } from "@expo/vector-icons";
import { Link, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
	FadeInDown,
	FadeInRight,
	useAnimatedStyle,
	useSharedValue,
	withSequence,
	withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import SmallHeader from "@/components/smallheader";
import { navHeight } from "@/components/nav";
import { Avatar, AvatarStack, Button, Heart, Tag } from "@/components/ui";

// Voornaam van een vriend. De naam kan leeg zijn.
function firstName(user) {
	return user?.name?.trim().split(" ")[0] || "Vriend";
}

// "Ahmed", "Ahmed and 1 other" of "Ahmed and 2 others", zoals in Figma.
function othersText(users) {
	const first = firstName(users[0]);
	if (users.length === 1) return first;
	if (users.length === 2) return `${first} and 1 other`;
	return `${first} and ${users.length - 1} others`;
}

// Hartje dat even groter wordt als je erop drukt.
function PopHeart({ saved, onPress }) {
	const scale = useSharedValue(1);
	const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

	function press() {
		scale.set(withSequence(withTiming(1.2, { duration: 120 }), withTiming(1, { duration: 120 })));
		onPress();
	}

	return (
		<Animated.View style={popStyle}>
			<Heart saved={saved} onPress={press} size={42} />
		</Animated.View>
	);
}

export default function FriendsScreen() {
	const insets = useSafeAreaInsets();
	const [friends, setFriends] = useState([]);
	const [plans, setPlans] = useState([]);
	const [saved, setSaved] = useState({});
	const [loaded, setLoaded] = useState(false);
	const [failed, setFailed] = useState(false);

	useFocusEffect(
		useCallback(() => {
			async function load() {
				const me = await api("/me");
				const all = await api("/friends");
				setFriends(
					all
						.filter((f) => f.status === "accepted" && f.requester && f.addressee)
						.map((f) => (f.requester.id === me.id ? f.addressee : f.requester)),
				);

				// Eén event per rij, met alle vrienden die ernaartoe gaan.
				const rows = await api("/friends/events");
				const events = {};
				for (const row of rows) {
					if (!row.event || !row.user) continue;
					const event = toEvent(row.event);
					if (!events[event.id]) events[event.id] = { event, users: [] };
					events[event.id].users.push(row.user);
				}
				setPlans(Object.values(events).sort((a, b) => (a.event.date ?? "").localeCompare(b.event.date ?? "")));
				// Verse data van de backend: de hartjes van vorige keer vergeten.
				setSaved({});
				setFailed(false);
			}
			load()
				.catch(() => setFailed(true))
				.finally(() => setLoaded(true));
		}, []),
	);

	async function toggleSave(event) {
		const isSaved = saved[event.id] ?? event.myStatus === "saved";
		setSaved((current) => ({ ...current, [event.id]: !isSaved }));
		try {
			await api(`/events/${event.id}/save`, { method: isSaved ? "DELETE" : "POST" });
		} catch {
			setSaved((current) => ({ ...current, [event.id]: isSaved }));
		}
	}

	return (
		<View style={styles.container}>
			<ScrollView contentContainerStyle={{ paddingTop: insets.top + 82, paddingBottom: navHeight + 40 }}>
				<SmallHeader title="Vrienden" />
				<Link href="/friends-list" style={styles.checkAll}>
					check all
				</Link>

				{friends.length > 0 && (
					<View style={styles.friendsRow}>
						<ScrollView
							horizontal
							showsHorizontalScrollIndicator={false}
							contentContainerStyle={styles.friendsScroll}
						>
							{friends.map((friend, index) => (
								<Animated.View key={friend.id} entering={FadeInRight.delay(Math.min(index, 6) * 50).duration(250)}>
									<Pressable onPress={() => router.push("/friends-list")}>
										<Avatar uri={friend.avatar_url} size={58} name={firstName(friend)} />
									</Pressable>
								</Animated.View>
							))}
						</ScrollView>
						<Pressable style={styles.addButton} onPress={() => router.push("/add-friend")}>
							<Ionicons name="person-add" size={20} color="#FFFFFF" />
						</Pressable>
					</View>
				)}

				{loaded && !failed && friends.length === 0 && (
					<Button label="Vriend toevoegen" onPress={() => router.push("/add-friend")} style={styles.addWide} />
				)}

				{failed && <Text style={styles.empty}>Kan je vrienden niet laden. Controleer je verbinding.</Text>}
				{loaded && !failed && plans.length === 0 && (
					<Text style={styles.empty}>Je vrienden hebben nog geen plannen.</Text>
				)}

				{plans.map(({ event, users }, index) => (
					<Animated.View key={event.id} entering={FadeInDown.delay(Math.min(index, 5) * 60).duration(300)}>
						{index > 0 && <View style={styles.line} />}
						<Pressable style={styles.plan} onPress={() => router.push({ pathname: "/detail", params: { id: event.id } })}>
							<View style={styles.planTop}>
								{event.category ? <Tag label={event.category} /> : <View />}
								<PopHeart
									saved={saved[event.id] ?? event.myStatus === "saved"}
									onPress={() => toggleSave(event)}
								/>
							</View>
							<Text style={styles.planTitle}>{event.title}</Text>
							<Text style={styles.planDate}>{[event.city, event.dateText].filter(Boolean).join(", ")}</Text>
							<AvatarStack
								uris={users.slice(0, 3).map((user) => user.avatar_url)}
								names={users.slice(0, 3).map((user) => user.name)}
								label={othersText(users)}
							/>
						</Pressable>
					</Animated.View>
				))}
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	// Boven de SmallHeader (zIndex 10), anders vangt de header de tik op.
	checkAll: {
		alignSelf: "flex-end",
		marginRight: 15,
		zIndex: 11,
		color: "#FFFFFF",
		fontSize: 14,
		textDecorationLine: "underline",
		fontFamily: "Poppins-Regular",
	},
	friendsRow: {
		flexDirection: "row",
		alignItems: "flex-start",
		paddingRight: 24,
		marginTop: 14,
		marginBottom: 30,
	},
	friendsScroll: {
		gap: 16,
		paddingLeft: 16,
		paddingRight: 8,
	},
	addButton: {
		width: 42,
		height: 42,
		borderRadius: 21,
		marginTop: 8,
		marginLeft: 8,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	addWide: {
		marginHorizontal: 16,
		marginTop: 24,
	},
	empty: {
		color: "#FFFFFF",
		fontSize: 16,
		fontFamily: "Poppins-Regular",
		margin: 16,
		marginTop: 30,
	},
	plan: {
		paddingHorizontal: 16,
		paddingVertical: 24,
	},
	planTop: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "flex-start",
	},
	planTitle: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 18,
		marginTop: 6,
		marginRight: 50,
	},
	planDate: {
		color: "#FFFFFF",
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		marginTop: 10,
		marginBottom: 12,
	},
	line: {
		height: 1,
		backgroundColor: "#FFFFFF",
		marginHorizontal: 48,
	},
});
