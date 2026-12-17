import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown, FadeOut, LinearTransition } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import { AvatarCircle, Button, EmptyState } from "@/components/ui";
import { colors, fonts } from "@/styles/colors";

function rowEntering(index) {
	return FadeInDown.delay(Math.min(index, 8) * 40).duration(250);
}
const rowExiting = FadeOut.duration(200);
const rowLayout = LinearTransition.duration(250);

export default function FriendsListScreen() {
	const [friends, setFriends] = useState([]);
	const [requests, setRequests] = useState([]);
	const [goingTo, setGoingTo] = useState({});
	const [search, setSearch] = useState("");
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

				const plans = {};
				for (const row of rows) {
					if (!row.event || !row.user) continue;
					const event = toEvent(row.event);
					const current = plans[row.user.id];
					if (!current || (event.date ?? "") < (current.date ?? "")) plans[row.user.id] = event;
				}
				setGoingTo(plans);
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

	const query = search.trim().toLowerCase();
	const shown = friends.filter((f) => (f.name ?? "").toLowerCase().includes(query));

	return (
		<SafeAreaView style={styles.container}>
			<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
				<View style={styles.top}>
					<Pressable
						style={styles.backButton}
						hitSlop={8}
						onPress={() => router.back()}
						accessibilityRole="button"
						accessibilityLabel="Terug"
					>
						<Image source={require("@/assets/icons/back_grey.svg")} style={styles.backIcon} contentFit="contain" />
					</Pressable>
					<Pressable
						style={styles.addButton}
						onPress={() => router.push("/add-friend")}
						accessibilityRole="button"
						accessibilityLabel="Vriend toevoegen"
					>
						<Image source={require("@/assets/icons/add_friend_grey.svg")} style={styles.addIcon} contentFit="contain" />
					</Pressable>
				</View>
				<View style={styles.search}>
					<Image source={require("@/assets/icons/search_green.svg")} style={styles.searchIcon} contentFit="contain" />
					<TextInput
						style={styles.searchInput}
						placeholder="Zoek vrienden"
						placeholderTextColor="#999999"
						value={search}
						onChangeText={setSearch}
						autoCorrect={false}
					/>
				</View>

				<View style={styles.list}>
					{requests.length > 0 && <Text style={styles.name}>Vriendschapsverzoeken</Text>}
					{requests.map((user, index) => (
						<Animated.View
							key={`request-${user.id}`}
							style={styles.request}
							entering={rowEntering(index)}
							exiting={rowExiting}
							layout={rowLayout}
						>
							<View style={styles.row}>
								<AvatarCircle uri={user.avatar_url} name={user.name} size={51} />
								<View style={styles.rowText}>
									<Text style={styles.name} numberOfLines={1}>
										{user.name}
									</Text>
									<Text style={styles.sub}>Wil je vriend zijn</Text>
								</View>
							</View>
							<View style={styles.requestButtons}>
								<Button label="Accepteren" onPress={() => accept(user)} style={styles.flex} />
								<Button label="Weigeren" variant="secondary" onPress={() => decline(user)} style={styles.flex} />
							</View>
						</Animated.View>
					))}

					{shown.map((user, index) => (
						<Animated.View
							key={`friend-${user.id}`}
							entering={rowEntering(index)}
							exiting={rowExiting}
							layout={rowLayout}
						>
							<Pressable
								style={styles.row}
								onPress={() => router.push({ pathname: "/friend-profile", params: { id: user.id } })}
								accessibilityRole="button"
								accessibilityLabel={user.name}
							>
								<AvatarCircle uri={user.avatar_url} name={user.name} size={51} />
								<View style={styles.rowText}>
									<Text style={styles.name} numberOfLines={1}>
										{user.name}
									</Text>
									<Text style={styles.sub} numberOfLines={1}>
										{goingTo[user.id] ? `Gaat naar ${goingTo[user.id].title}` : "Nog geen plannen"}
									</Text>
								</View>
								<Image source={require("@/assets/icons/chevron_right_green.svg")} style={styles.chevron} contentFit="contain" />
							</Pressable>
						</Animated.View>
					))}

					{!loaded && <ActivityIndicator size="large" color={colors.green} />}
					{failed && <EmptyState title="Kan je vrienden niet laden" text="Controleer je verbinding." />}
					{loaded && !failed && friends.length === 0 && requests.length === 0 && (
						<EmptyState title="Je hebt nog geen vrienden" text="Voeg vrienden toe met de knop rechtsboven." />
					)}
					{friends.length > 0 && shown.length === 0 && (
						<EmptyState title="Geen vrienden gevonden" text="Probeer een andere naam." />
					)}
				</View>
			</ScrollView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		paddingHorizontal: 16,
	},
	content: {
		gap: 32,
		paddingTop: 16,
		paddingBottom: 32,
	},
	top: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
	},
	backButton: {
		width: 38,
		height: 38,
		borderRadius: 19,
		backgroundColor: colors.green,
		alignItems: "center",
		justifyContent: "center",
	},
	backIcon: {
		width: 11,
		height: 14,
	},
	addButton: {
		width: 45,
		height: 45,
		borderRadius: 22.5,
		backgroundColor: colors.green,
		alignItems: "center",
		justifyContent: "center",
	},
	addIcon: {
		width: 23,
		height: 20,
	},
	search: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 36,
		paddingHorizontal: 16,
		borderRadius: 39,
		borderWidth: 1,
		borderColor: colors.green,
		backgroundColor: colors.white,
	},
	searchIcon: {
		width: 14,
		height: 14,
	},
	searchInput: {
		flex: 1,
		paddingVertical: 0,
		fontSize: 14,
		fontFamily: fonts.body,
		color: colors.background,
	},
	list: {
		gap: 16,
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		gap: 16,
	},
	rowText: {
		flex: 1,
	},
	name: {
		color: colors.white,
		fontFamily: fonts.title,
		fontSize: 20,
		lineHeight: 30,
	},
	sub: {
		color: colors.white,
		fontFamily: fonts.body,
		fontSize: 14,
	},
	chevron: {
		width: 10,
		height: 17,
	},
	request: {
		gap: 16,
	},
	requestButtons: {
		flexDirection: "row",
		gap: 8,
	},
	flex: {
		flex: 1,
	},
});
