import { Ionicons } from "@expo/vector-icons";
import { Link, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeInRight, FadeOut, LinearTransition } from "react-native-reanimated";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import SmallHeader from "@/components/smallheader";
import { navHeight } from "@/components/nav";
import { Avatar, AvatarCircle, AvatarStack, Button, EmptyState, Heart, Tag } from "@/components/ui";

// Voornaam van een vriend. De naam kan leeg zijn.
function firstName(user) {
	return user?.name?.trim().split(" ")[0] || "Vriend";
}

// "concert" -> "Concert"
function capitalize(text) {
	return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

// "Ahmed", "Ahmed and 1 other" of "Ahmed and 2 others", zoals in Figma.
function othersText(users) {
	const first = firstName(users[0]);
	if (users.length === 1) return first;
	if (users.length === 2) return `${first} and 1 other`;
	return `${first} and ${users.length - 1} others`;
}

export default function FriendsScreen() {
	const [friends, setFriends] = useState([]);
	const [requests, setRequests] = useState([]);
	const [plans, setPlans] = useState([]);
	const [saved, setSaved] = useState({});
	const [loaded, setLoaded] = useState(false);
	const [failed, setFailed] = useState(false);
	// Telt op na aanvaarden, dan laadt alles opnieuw.
	const [reload, setReload] = useState(0);

	useFocusEffect(
		useCallback(() => {
			async function load() {
				const [me, friendships, rows] = await Promise.all([api("/me"), api("/friends"), api("/friends/events")]);
				const links = friendships.filter((link) => link.requester && link.addressee);
				const incoming = links.filter((link) => link.status === "pending" && link.addressee.id === me.id);
				const accepted = links.filter((link) => link.status === "accepted");
				setRequests(incoming.map((link) => link.requester));
				setFriends(accepted.map((link) => (link.requester.id === me.id ? link.addressee : link.requester)));

				// Eén event per rij, met alle vrienden die ernaartoe gaan.
				const events = {};
				for (const row of rows) {
					if (!row.event || !row.user) continue;
					// is_saved apart en nie myStatus: bewaard EN going geeft myStatus "going" en dan stond het hartje leeg
					const event = { ...toEvent(row.event), isSaved: row.event.is_saved };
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
			// reload staat er bewust in: nieuwe waarde = opnieuw laden
			// eslint-disable-next-line react-hooks/exhaustive-deps
		}, [reload]),
	);

	async function accept(user) {
		setRequests((current) => current.filter((r) => r.id !== user.id));
		setFriends((current) => [...current, user]);
		try {
			await api(`/friends/${user.id}/accept`, { method: "POST" });
			setReload((count) => count + 1);
		} catch (error) {
			setFriends((current) => current.filter((f) => f.id !== user.id));
			// bij 404 is het verzoek ingetrokken, dus gwn uit de lijst laten
			if (error.status === 404) return;
			setRequests((current) => [...current, user]);
			Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
		}
	}

	async function decline(user) {
		setRequests((current) => current.filter((r) => r.id !== user.id));
		try {
			await api(`/friends/${user.id}`, { method: "DELETE" });
		} catch (error) {
			// 404: het verzoek is al weg.
			if (error.status === 404) return;
			setRequests((current) => [...current, user]);
			Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
		}
	}

	// Een hartje dat je hier aantikte wint van wat de backend zei.
	function isSaved(event) {
		return saved[event.id] ?? event.isSaved;
	}

	async function toggleSave(event) {
		const wasSaved = isSaved(event);
		setSaved((current) => ({ ...current, [event.id]: !wasSaved }));
		try {
			await api(`/events/${event.id}/save`, { method: wasSaved ? "DELETE" : "POST" });
		} catch {
			setSaved((current) => ({ ...current, [event.id]: wasSaved }));
		}
	}

	return (
		<View style={styles.container}>
			<ScrollView contentContainerStyle={{ paddingBottom: navHeight + 40 }}>
				<SmallHeader title="Vrienden" />
				<Link href="/friends-list" asChild>
					<Pressable hitSlop={12} style={styles.checkAll} accessibilityRole="link">
						<Text style={styles.checkAllText}>check all</Text>
					</Pressable>
				</Link>

				{!loaded && <ActivityIndicator size="large" color="#1EFF00" style={styles.loading} />}
				{failed && <EmptyState title="Kan je vrienden niet laden" text="Controleer je verbinding." />}

				{requests.length > 0 && <Text style={styles.sectionTitle}>Vriendschapsverzoeken</Text>}
				{requests.map((user) => (
					<Animated.View
						key={`request-${user.id}`}
						style={styles.request}
						exiting={FadeOut.duration(200)}
						layout={LinearTransition.duration(250)}
					>
						<View style={styles.requestTop}>
							<AvatarCircle uri={user.avatar_url} name={user.name} size={50} />
							<View style={styles.requestText}>
								<Text style={styles.requestName} numberOfLines={1}>
									{user.name}
								</Text>
								<Text style={styles.requestSub}>Wil je vriend zijn</Text>
							</View>
						</View>
						<View style={styles.requestButtons}>
							<Button label="Accepteren" onPress={() => accept(user)} style={styles.flex} />
							<Button label="Weigeren" variant="secondary" onPress={() => decline(user)} style={styles.flex} />
						</View>
					</Animated.View>
				))}

				{friends.length > 0 && (
					<View style={styles.friendsRow}>
						<ScrollView
							horizontal
							showsHorizontalScrollIndicator={false}
							contentContainerStyle={styles.friendsScroll}
						>
							{friends.map((friend, index) => (
								<Animated.View key={friend.id} entering={FadeInRight.delay(Math.min(index, 6) * 50).duration(250)}>
									<Pressable
										onPress={() => router.push({ pathname: "/friend-profile", params: { id: friend.id } })}
										accessibilityRole="button"
										accessibilityLabel={friend.name}
									>
										<Avatar uri={friend.avatar_url} size={58} name={firstName(friend)} />
									</Pressable>
								</Animated.View>
							))}
						</ScrollView>
						<Pressable
							style={styles.addButton}
							hitSlop={4}
							onPress={() => router.push("/add-friend")}
							accessibilityRole="button"
							accessibilityLabel="Vriend toevoegen"
						>
							<Ionicons name="person-add" size={20} color="#FFFFFF" />
						</Pressable>
					</View>
				)}

				{loaded && !failed && friends.length === 0 && (
					<View>
						<EmptyState title="Je hebt nog geen vrienden" />
						<Button label="Vriend toevoegen" onPress={() => router.push("/add-friend")} style={styles.addWide} />
					</View>
				)}
				{loaded && !failed && friends.length > 0 && plans.length === 0 && (
					<EmptyState title="Nog geen plannen" text="Je vrienden hebben nog geen plannen." />
				)}

				{plans.map(({ event, users }, index) => (
					<Animated.View key={event.id} entering={FadeInDown.delay(Math.min(index, 5) * 60).duration(300)}>
						<View style={styles.plan}>
							{/* De hartknop staat naast de rij, niet erin: een knop in een knop werkt slecht met een schermlezer. */}
							<Pressable
								onPress={() => router.push({ pathname: "/detail", params: { id: event.id } })}
								accessibilityRole="button"
								accessibilityLabel={event.title}
							>
								<View style={styles.planTop}>{event.category ? <Tag label={capitalize(event.category)} /> : <View />}</View>
								<Text style={styles.planTitle}>{event.title}</Text>
								<Text style={styles.planDate}>{[event.city, event.dateText].filter(Boolean).join(", ")}</Text>
								<AvatarStack
									uris={users.slice(0, 3).map((user) => user.avatar_url)}
									names={users.slice(0, 3).map((user) => user.name)}
									label={othersText(users)}
								/>
							</Pressable>
							{/* Heart popt zelf al als het aan gaat. */}
							<View style={styles.heart}>
								<Heart saved={isSaved(event)} onPress={() => toggleSave(event)} size={42} />
							</View>
						</View>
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
	flex: {
		flex: 1,
	},
	// Boven de SmallHeader (zIndex 10), anders vangt de header de tik op.
	checkAll: {
		// De SmallHeader neemt zelf de ruimte bovenaan in. "check all" schuift een beetje onder de header.
		marginTop: -28,
		alignSelf: "flex-end",
		marginRight: 15,
		zIndex: 11,
	},
	checkAllText: {
		color: "#FFFFFF",
		fontSize: 14,
		textDecorationLine: "underline",
		fontFamily: "Poppins-Regular",
	},
	loading: {
		marginTop: 40,
	},
	sectionTitle: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 18,
		marginHorizontal: 16,
		marginTop: 20,
	},
	request: {
		marginHorizontal: 16,
		paddingVertical: 12,
	},
	requestTop: {
		flexDirection: "row",
		alignItems: "center",
	},
	requestText: {
		flex: 1,
		marginLeft: 16,
	},
	requestName: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 18,
	},
	requestSub: {
		color: "#FFFFFF",
		fontFamily: "Poppins-Regular",
		fontSize: 14,
	},
	requestButtons: {
		flexDirection: "row",
		gap: 8,
		marginTop: 12,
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
	},
	plan: {
		paddingHorizontal: 16,
		paddingVertical: 24,
	},
	planTop: {
		minHeight: 42,
		alignItems: "flex-start",
	},
	heart: {
		position: "absolute",
		top: 24,
		right: 16,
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
});
