import { Ionicons } from "@expo/vector-icons";
import { Link, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import SmallHeader, { smallHeaderHeight } from "@/components/smallheader";
import { navHeight } from "@/components/nav";
import { Avatar, AvatarStack, Button, Heart, Tag } from "@/components/ui";

export default function FriendsScreen() {
	const [friends, setFriends] = useState([]);
	const [plans, setPlans] = useState([]);
	const [saved, setSaved] = useState({});

	useFocusEffect(
		useCallback(() => {
			async function load() {
				const me = await api("/me");
				const all = await api("/friends");
				const friendships = all.filter((f) => f.status === "accepted");
				setFriends(friendships.map((f) => (f.requester.id === me.id ? f.addressee : f.requester)));

				// Eén event per rij, met alle vrienden die ernaartoe gaan.
				const rows = await api("/friends/events");
				const events = {};
				for (const row of rows) {
					const event = toEvent(row.event);
					if (!events[event.id]) events[event.id] = { event, users: [] };
					events[event.id].users.push(row.user);
				}
				setPlans(Object.values(events));
			}
			load();
		}, []),
	);

	async function toggleSave(id) {
		const isSaved = saved[id];
		setSaved({ ...saved, [id]: !isSaved });
		await api(`/events/${id}/save`, { method: isSaved ? "DELETE" : "POST" });
	}

	function othersText(users) {
		const first = users[0].name.split(" ")[0];
		if (users.length === 1) return first;
		if (users.length === 2) return `${first} and 1 other`;
		return `${first} and ${users.length - 1} others`;
	}

	return (
		<View style={styles.container}>
			<ScrollView
				contentContainerStyle={{ paddingTop: smallHeaderHeight + 50, paddingBottom: navHeight + 40 }}
			>
				<SmallHeader title="Vrienden" />
				<Link href="/friends-list" style={styles.checkAll}>
					check all
				</Link>
				<View style={styles.friendsRow}>
					<ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
						{friends.map((friend) => (
							<Pressable key={friend.id} onPress={() => router.push("/friends-list")} style={styles.friend}>
								<Avatar uri={friend.avatar_url} size={58} name={friend.name.split(" ")[0]} />
							</Pressable>
						))}
					</ScrollView>
					<Pressable style={styles.addButton} onPress={() => router.push("/add-friend")}>
						<Ionicons name="person-add" size={20} color="#FFFFFF" />
					</Pressable>
				</View>

				{friends.length === 0 && (
					<Button label="Vriend toevoegen" onPress={() => router.push("/add-friend")} style={styles.addWide} />
				)}

				{plans.length === 0 && <Text style={styles.empty}>Je vrienden hebben nog geen plannen.</Text>}
				{plans.map(({ event, users }, index) => (
					<View key={event.id}>
						{index > 0 && <View style={styles.line} />}
						<Pressable style={styles.plan} onPress={() => router.push(`/event/${event.id}`)}>
							<View style={styles.planTop}>
								{event.category ? <Tag label={event.category} /> : <View />}
								<Heart saved={saved[event.id]} onPress={() => toggleSave(event.id)} />
							</View>
							<Text style={styles.planTitle}>{event.title}</Text>
							<Text style={styles.planDate}>
								{event.city}, {event.dateText}
							</Text>
							<AvatarStack uris={users.slice(0, 3).map((u) => u.avatar_url)} label={othersText(users)} />
						</Pressable>
					</View>
				))}
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	checkAll: {
		alignSelf: "flex-end",
		marginRight: 15,
		color: "#FFFFFF",
		fontSize: 14,
		textDecorationLine: "underline",
		fontFamily: "Poppins-Regular",
	},
	friendsRow: {
		flexDirection: "row",
		alignItems: "flex-start",
		paddingHorizontal: 16,
		marginTop: 10,
	},
	friend: {
		marginRight: 12,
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
		marginTop: 16,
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
		paddingVertical: 20,
	},
	planTop: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "flex-start",
	},
	planTitle: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 20,
		marginTop: 6,
		marginRight: 50,
	},
	planDate: {
		color: "#FFFFFF",
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		marginVertical: 10,
	},
	line: {
		height: 1,
		backgroundColor: "#FFFFFF",
		marginHorizontal: 48,
	},
});
