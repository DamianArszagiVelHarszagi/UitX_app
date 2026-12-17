import { Image } from "expo-image";
import { Link, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeInRight, FadeOut, LinearTransition } from "react-native-reanimated";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import SmallHeader from "@/components/smallheader";
import { navHeight } from "@/components/nav";
import { Avatar, AvatarCircle, AvatarStack, Button, EmptyState, Heart, Tag } from "@/components/ui";
import { colors, fonts } from "@/styles/colors";

function firstName(user) {
	return user?.name?.trim().split(" ")[0] || "Vriend";
}

function capitalize(text) {
	return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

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

				const events = {};
				for (const row of rows) {
					if (!row.event || !row.user) continue;
					const event = toEvent(row.event);
					if (!events[event.id]) events[event.id] = { event, users: [] };
					events[event.id].users.push(row.user);
				}
				setPlans(Object.values(events).sort((a, b) => (a.event.date ?? "").localeCompare(b.event.date ?? "")));
				setSaved({});
				setFailed(false);
			}
			load()
				.catch(() => setFailed(true))
				.finally(() => setLoaded(true));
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
			if (error.status === 404) return;
			setRequests((current) => [...current, user]);
			Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
		}
	}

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
			<ScrollView contentContainerStyle={{ paddingBottom: navHeight + 32 }}>
				<SmallHeader title="Vrienden" />
				<Link href="/friends-list" asChild>
					<Pressable hitSlop={12} style={styles.checkAll} accessibilityRole="link">
						<Text style={styles.checkAllText}>check all</Text>
					</Pressable>
				</Link>

				{!loaded && <ActivityIndicator size="large" color={colors.green} style={styles.loading} />}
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
							<AvatarCircle uri={user.avatar_url} name={user.name} size={51} />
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
										<Avatar uri={friend.avatar_url} size={66} name={firstName(friend)} />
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
							<Image
								source={require("@/assets/icons/add_friend_grey.svg")}
								style={styles.addIcon}
								contentFit="contain"
							/>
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

				<View style={styles.plans}>
					{plans.map(({ event, users }, index) => (
						<Animated.View key={event.id} entering={FadeInDown.delay(Math.min(index, 5) * 60).duration(300)}>
							<Pressable
								style={styles.plan}
								onPress={() => router.push({ pathname: "/detail", params: { id: event.id } })}
								accessibilityRole="button"
								accessibilityLabel={event.title}
							>
								<View style={styles.planTop}>
									{event.category ? <Tag label={capitalize(event.category)} /> : <View />}
									<View style={styles.heartSpace} />
								</View>
								<View>
									<Text style={styles.planTitle}>{event.title}</Text>
									<Text style={styles.planMeta}>{[event.dateText, event.city].filter(Boolean).join(", ")}</Text>
								</View>
								<AvatarStack
									uris={users.slice(0, 3).map((user) => user.avatar_url)}
									names={users.slice(0, 3).map((user) => user.name)}
									label={othersText(users)}
									size={26}
								/>
							</Pressable>
							{/* hart buiten de kaart, anders vindt een schermlezer het niet */}
							<View style={styles.heart}>
								<Heart saved={isSaved(event)} onPress={() => toggleSave(event)} size={42} />
							</View>
						</Animated.View>
					))}
				</View>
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
	checkAll: {
		alignSelf: "flex-end",
		marginTop: 8,
		marginRight: 16,
	},
	checkAllText: {
		color: colors.green,
		fontSize: 14,
		textDecorationLine: "underline",
		fontFamily: fonts.title,
	},
	loading: {
		marginTop: 32,
	},
	sectionTitle: {
		color: colors.white,
		fontFamily: fonts.title,
		fontSize: 20,
		lineHeight: 30,
		marginHorizontal: 16,
		marginTop: 32,
	},
	request: {
		marginHorizontal: 16,
		marginTop: 16,
		gap: 16,
	},
	requestTop: {
		flexDirection: "row",
		alignItems: "center",
		gap: 16,
	},
	requestText: {
		flex: 1,
	},
	requestName: {
		color: colors.white,
		fontFamily: fonts.title,
		fontSize: 20,
		lineHeight: 30,
	},
	requestSub: {
		color: colors.white,
		fontFamily: fonts.body,
		fontSize: 14,
	},
	requestButtons: {
		flexDirection: "row",
		gap: 8,
	},
	friendsRow: {
		flexDirection: "row",
		alignItems: "center",
		paddingRight: 16,
		marginTop: 8,
	},
	friendsScroll: {
		gap: 16,
		paddingLeft: 16,
	},
	addButton: {
		width: 45,
		height: 45,
		borderRadius: 22.5,
		marginLeft: 16,
		backgroundColor: colors.green,
		alignItems: "center",
		justifyContent: "center",
	},
	addIcon: {
		width: 23,
		height: 20,
	},
	addWide: {
		marginHorizontal: 16,
	},
	plans: {
		gap: 32,
		marginTop: 32,
		paddingHorizontal: 16,
	},
	plan: {
		gap: 8,
	},
	heartSpace: {
		width: 42,
		height: 42,
	},
	heart: {
		position: "absolute",
		top: 0,
		right: 0,
	},
	planTop: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
	},
	planTitle: {
		color: colors.white,
		fontFamily: fonts.title,
		fontSize: 20,
		lineHeight: 30,
	},
	planMeta: {
		color: colors.white,
		fontFamily: fonts.titleRegular,
		fontSize: 14,
	},
});
