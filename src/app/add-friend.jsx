import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { AvatarStack, Button } from "@/components/ui";

export default function AddFriendScreen() {
	const [search, setSearch] = useState("");
	// Het antwoord van de laatste zoekopdracht, met de zoektekst erbij.
	const [result, setResult] = useState({ query: "", users: [], failed: false });
	// Wat je hier zelf veranderde: "none", "friend", "sent" of "incoming". Anders telt user.relation.
	const [changed, setChanged] = useState({});
	const [code, setCode] = useState(null);
	const [codeFailed, setCodeFailed] = useState(false);

	const query = search.trim();
	const searching = query.length >= 2;
	const done = result.query === query;

	// Je eigen vriendencode, om te delen.
	useEffect(() => {
		api("/me")
			.then((me) => setCode(me?.friend_code || null))
			.catch(() => setCodeFailed(true));
	}, []);

	// Zoeken 300 ms na de laatste letter. Een ouder antwoord overschrijft geen nieuwer.
	useEffect(() => {
		if (!searching) return;
		let ignore = false;
		const timer = setTimeout(() => {
			api(`/users?search=${encodeURIComponent(query)}`)
				.then((data) => {
					if (!ignore) setResult({ query, users: data?.data ?? [], failed: false });
				})
				.catch(() => {
					if (!ignore) setResult({ query, users: [], failed: true });
				});
		}, 300);
		return () => {
			ignore = true;
			clearTimeout(timer);
		};
	}, [query, searching]);

	async function shareCode() {
		try {
			await Share.share({ message: `Voeg me toe op UitX met mijn code ${code}` });
		} catch (error) {
			Alert.alert(error.message);
		}
	}

	function openProfile(user) {
		router.push({ pathname: "/friend-profile", params: { id: user.id } });
	}

	// Toont meteen de nieuwe relatie, stuurt de vraag en zet terug als het mislukt.
	async function change(user, before, after, path, method) {
		setChanged((current) => ({ ...current, [user.id]: after }));
		try {
			await api(path, { method });
		} catch (error) {
			// Al gebeurd: het verzoek is al weg (404 bij verwijderen) of bestaat al (409).
			if ((method === "DELETE" && error.status === 404) || error.status === 409) return;
			setChanged((current) => ({ ...current, [user.id]: before }));
			Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
		}
	}

	return (
		<SafeAreaView style={styles.container}>
			<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
				<View style={styles.top}>
					<Pressable style={styles.round} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Terug">
						<Ionicons name="chevron-back" size={24} color="#FFFFFF" />
					</Pressable>
				</View>
				<View style={styles.search}>
					<Ionicons name="search" size={18} color="#1EFF00" />
					<TextInput
						style={styles.searchInput}
						placeholder="Zoek op naam of code"
						placeholderTextColor="#8E8E93"
						value={search}
						onChangeText={setSearch}
						autoCapitalize="none"
						autoCorrect={false}
					/>
				</View>

				<View style={{ height: 68 }} />

				{!searching && (
					<Animated.View entering={FadeIn.duration(250)} style={styles.codeBox}>
						<Text style={styles.codeLabel}>Jouw code</Text>
						{code && <Text style={styles.code}>{code}</Text>}
						{!code && !codeFailed && <ActivityIndicator size="large" color="#1EFF00" />}
						{!code && codeFailed && <Text style={styles.codeText}>Kan je code niet laden. Controleer je verbinding.</Text>}
						<Text style={styles.codeText}>Deel je code zodat vrienden je kunnen vinden.</Text>
						{code && <Button label="Deel je code" onPress={shareCode} style={styles.shareButton} />}
					</Animated.View>
				)}

				{searching && !done && <ActivityIndicator size="large" color="#1EFF00" style={styles.loading} />}

				{searching &&
					done &&
					result.users.map((user, index) => {
						const status = changed[user.id] ?? user.relation ?? "none";
						return (
							<Animated.View key={user.id} entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(250)}>
								<Pressable
									style={styles.row}
									onPress={() => openProfile(user)}
									disabled={status !== "friend"}
								>
									<View style={styles.rowTop}>
										<AvatarStack uris={[user.avatar_url]} names={[user.name]} size={50} />
										<Text style={styles.name} numberOfLines={1}>
											{user.name}
										</Text>
										{/* Nieuwe key bij elke status: de knop komt zacht opnieuw binnen. */}
										<Animated.View key={status} entering={FadeIn.duration(200)}>
											{status === "none" && (
												<Button
													label="Toevoegen"
													onPress={() => change(user, status, "sent", `/friends/${user.id}`, "POST")}
												/>
											)}
											{status === "sent" && (
												<Button
													label="Annuleren"
													variant="secondary"
													onPress={() => change(user, status, "none", `/friends/${user.id}`, "DELETE")}
												/>
											)}
											{status === "friend" && (
												<Button label="Vriend" variant="secondary" onPress={() => openProfile(user)} />
											)}
										</Animated.View>
									</View>
									{status === "incoming" && (
										<Animated.View entering={FadeIn.duration(200)} style={styles.requestButtons}>
											<Button
												label="Accepteren"
												onPress={() => change(user, status, "friend", `/friends/${user.id}/accept`, "POST")}
												style={styles.flex}
											/>
											<Button
												label="Weigeren"
												variant="secondary"
												onPress={() => change(user, status, "none", `/friends/${user.id}`, "DELETE")}
												style={styles.flex}
											/>
										</Animated.View>
									)}
								</Pressable>
							</Animated.View>
						);
					})}

				{searching && done && result.failed && (
					<Text style={styles.empty}>Kan niet zoeken. Controleer je verbinding.</Text>
				)}
				{searching && done && !result.failed && result.users.length === 0 && (
					<Text style={styles.empty}>Niemand gevonden.</Text>
				)}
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
		paddingBottom: 40,
	},
	flex: {
		flex: 1,
	},
	top: {
		flexDirection: "row",
		marginTop: 16,
		paddingLeft: 10,
	},
	round: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	search: {
		flexDirection: "row",
		alignItems: "center",
		height: 40,
		marginTop: 36,
		marginHorizontal: 7,
		paddingHorizontal: 14,
		borderRadius: 30,
		borderWidth: 1,
		borderColor: "#1EFF00",
		backgroundColor: "#FFFFFF",
	},
	searchInput: {
		flex: 1,
		marginLeft: 8,
		fontSize: 16,
		fontFamily: "Poppins-Regular",
		color: "#40404A",
	},
	codeBox: {
		alignItems: "center",
		gap: 12,
		marginHorizontal: 7,
		padding: 24,
		borderRadius: 15,
		borderWidth: 1,
		borderColor: "#1EFF00",
	},
	codeLabel: {
		color: "#FFFFFF",
		fontFamily: "Poppins-Bold",
		fontSize: 16,
	},
	code: {
		color: "#1EFF00",
		fontFamily: "Reservation-Wide",
		fontSize: 32,
	},
	codeText: {
		color: "#FFFFFF",
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		textAlign: "center",
	},
	shareButton: {
		alignSelf: "stretch",
		marginTop: 8,
	},
	loading: {
		marginTop: 20,
	},
	row: {
		paddingVertical: 10,
		borderBottomWidth: 1,
		borderBottomColor: "#FFFFFF",
	},
	rowTop: {
		flexDirection: "row",
		alignItems: "center",
	},
	name: {
		flex: 1,
		marginLeft: 16,
		marginRight: 8,
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 18,
	},
	requestButtons: {
		flexDirection: "row",
		gap: 8,
		marginTop: 12,
	},
	empty: {
		color: "#FFFFFF",
		fontSize: 16,
		fontFamily: "Poppins-Regular",
		textAlign: "center",
		marginTop: 20,
	},
});
