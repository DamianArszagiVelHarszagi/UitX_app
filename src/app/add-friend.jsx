import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { AvatarStack, Button, EmptyState } from "@/components/ui";

// Kleine knop in een rij: groen gevuld, of groen omlijnd met outline.
function Pill({ label, onPress, outline }) {
	return (
		<Pressable
			onPress={onPress}
			hitSlop={6}
			accessibilityRole="button"
			style={[styles.pill, outline && styles.pillOutline]}
		>
			<Text style={styles.pillLabel}>{label}</Text>
		</Pressable>
	);
}

export default function AddFriendScreen() {
	const [search, setSearch] = useState("");
	// Het antwoord van de laatste zoekopdracht, met de zoektekst erbij.
	const [result, setResult] = useState({ query: "", users: [], failed: false });
	// Wat je hier zelf veranderde: "none", "friend", "sent" of "incoming". Anders telt user.relation.
	const [changed, setChanged] = useState({});
	// Telt op bij elke keer dat het scherm weer in beeld komt, zodat we opnieuw zoeken.
	const [refresh, setRefresh] = useState(0);
	const [code, setCode] = useState(null);
	const [codeFailed, setCodeFailed] = useState(false);

	const query = search.trim();
	const searching = query.length >= 2;
	// Het antwoord hoort bij de tekst die nu in het zoekveld staat.
	const done = searching && result.query === query;

	// Je eigen vriendencode, om te delen.
	useEffect(() => {
		api("/me")
			.then((me) => setCode(me?.friend_code || null))
			.catch(() => setCodeFailed(true));
	}, []);

	// Terug uit een profiel (bv. vriend verwijderd): de zoekresultaten opnieuw ophalen.
	useFocusEffect(
		useCallback(() => {
			setRefresh((count) => count + 1);
		}, []),
	);

	// Zoeken 300 ms na de laatste letter. Een ouder antwoord overschrijft geen nieuwer.
	useEffect(() => {
		if (!searching) return;
		let ignore = false;
		const timer = setTimeout(() => {
			api(`/users?search=${encodeURIComponent(query)}`)
				.then((data) => {
					if (ignore) return;
					// verse data van de backend, dus wat we zelf aanpasten mag weg
					setChanged({});
					setResult({ query, users: data?.data ?? [], failed: false });
				})
				.catch(() => {
					if (!ignore) setResult({ query, users: [], failed: true });
				});
		}, 300);
		return () => {
			ignore = true;
			clearTimeout(timer);
		};
	}, [query, searching, refresh]);

	async function shareCode() {
		try {
			await Share.share({ message: `Voeg me toe op UitX met mijn code ${code}` });
		} catch (error) {
			Alert.alert(error.message);
		}
	}

	// Toont meteen de nieuwe relatie, stuurt de vraag en zet terug als het mislukt.
	async function change(user, before, after, path, method) {
		setChanged((current) => ({ ...current, [user.id]: after }));
		try {
			await api(path, { method });
		} catch (error) {
			if (method === "DELETE" && error.status === 404) return;
			if (error.status === 409) {
				// bestaat al, bv. de ander stuurde jou net een verzoek: de echte staat ophalen
				api(`/users/${user.id}`)
					.then((fresh) => setChanged((current) => ({ ...current, [user.id]: fresh?.relation ?? before })))
					.catch(() => setChanged((current) => ({ ...current, [user.id]: before })));
				return;
			}
			setChanged((current) => ({ ...current, [user.id]: before }));
			Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
		}
	}

	return (
		<SafeAreaView style={styles.container}>
			<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
				<View style={styles.top}>
					<Pressable
						style={styles.round}
						hitSlop={4}
						onPress={() => router.back()}
						accessibilityRole="button"
						accessibilityLabel="Terug"
					>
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

				{done &&
					result.users.map((user, index) => {
						const status = changed[user.id] ?? user.relation ?? "none";
						return (
							<Animated.View key={user.id} entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(250)}>
								<View style={styles.row}>
									{/* Alleen een vriend opent het profiel. De knoppen staan hier buiten, een knop in een knop werkt slecht met een schermlezer. */}
									<Pressable
										style={styles.main}
										onPress={() => router.push({ pathname: "/friend-profile", params: { id: user.id } })}
										disabled={status !== "friend"}
										accessibilityRole={status === "friend" ? "button" : undefined}
										accessibilityLabel={user.name}
									>
										<AvatarStack uris={[user.avatar_url]} names={[user.name]} size={50} />
										<Text style={styles.name} numberOfLines={1}>
											{user.name}
										</Text>
									</Pressable>
									{/* Nieuwe key bij elke status: de knop komt zacht opnieuw binnen. */}
									<Animated.View key={status} entering={FadeIn.duration(200)}>
										{status === "none" && (
											<Pill label="Toevoegen" onPress={() => change(user, status, "sent", `/friends/${user.id}`, "POST")} />
										)}
										{status === "sent" && (
											<Pill
												label="Annuleren"
												outline
												onPress={() => change(user, status, "none", `/friends/${user.id}`, "DELETE")}
											/>
										)}
										{status === "friend" && <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />}
									</Animated.View>
								</View>
								{status === "incoming" && (
									<Animated.View entering={FadeIn.duration(200)} style={styles.pills}>
										<Pill
											label="Accepteren"
											onPress={() => change(user, status, "friend", `/friends/${user.id}/accept`, "POST")}
										/>
										<Pill
											label="Weigeren"
											outline
											onPress={() => change(user, status, "none", `/friends/${user.id}`, "DELETE")}
										/>
									</Animated.View>
								)}
							</Animated.View>
						);
					})}

				{done && result.failed && (
					<EmptyState title="Kan niet zoeken" text="Controleer je verbinding." />
				)}
				{done && !result.failed && result.users.length === 0 && (
					<EmptyState title="Niemand gevonden" text="Probeer een andere naam of code." />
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
		paddingVertical: 0,
		fontSize: 16,
		fontFamily: "Poppins-Regular",
		color: "#000000",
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
		fontFamily: "Reservation-Wide",
		fontSize: 18,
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
		flexDirection: "row",
		alignItems: "center",
		paddingVertical: 10,
		paddingRight: 6,
	},
	main: {
		flex: 1,
		flexDirection: "row",
		alignItems: "center",
	},
	name: {
		flex: 1,
		marginLeft: 19,
		marginRight: 8,
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 18,
	},
	pills: {
		flexDirection: "row",
		gap: 8,
		marginLeft: 69,
		marginBottom: 6,
	},
	pill: {
		height: 32,
		paddingHorizontal: 16,
		borderRadius: 10,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	pillOutline: {
		borderWidth: 1,
		borderColor: "#1EFF00",
		backgroundColor: "transparent",
	},
	pillLabel: {
		color: "#FFFFFF",
		fontFamily: "Poppins-Bold",
		fontSize: 14,
	},
});
