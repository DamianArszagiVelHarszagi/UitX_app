import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Linking,
	Pressable,
	ScrollView,
	Share,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { AvatarCircle, Button, EmptyState } from "@/components/ui";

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

// haalt "UITX-K4M7" uit een geplakt deelbericht of een qr, anders null
function findCode(text) {
	return text.toUpperCase().match(/\bUITX-[A-Z0-9]{4}\b/)?.[0] ?? null;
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
	// null, "qr" (mijn qr tonen) of "scan" (camera open)
	const [mode, setMode] = useState(null);
	const [scanText, setScanText] = useState(null);
	const [permission, requestPermission, getPermission] = useCameraPermissions();
	// de camera roept onBarcodeScanned tig keer na elkaar op, zo verwerken we maar 1 scan
	const busy = useRef(false);

	// wie het hele deelbericht plakt, zoekt gwn op de code
	const query = findCode(search) ?? search.trim();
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

	// Bij elke druk opnieuw checken, misschien zette je de camera net aan in de instellingen.
	async function startScan() {
		setScanText(null);
		setMode("scan");
		const answer = await getPermission();
		if (!answer.granted && answer.canAskAgain) requestPermission();
	}

	async function scanned({ data }) {
		if (busy.current) return;
		const scannedCode = findCode(data);
		if (!scannedCode) {
			setScanText("Dit is geen UitX-code. Scan de QR-code in de app van je vriend.");
			return;
		}
		busy.current = true;
		setMode(null);
		const [title, text] = await addByCode(scannedCode);
		Alert.alert(title, text);
		busy.current = false;
	}

	// Zoekt wie die code heeft en stuurt meteen een verzoek. Geeft [titel, tekst] terug voor de melding.
	async function addByCode(scannedCode) {
		if (scannedCode === code) return ["Dat is je eigen code", "Scan de QR-code van een vriend."];
		try {
			const data = await api(`/users?search=${encodeURIComponent(scannedCode)}`);
			const user = data?.data?.[0];
			if (!user) return ["Code niet gevonden", `Niemand heeft de code ${scannedCode}.`];
			const name = user.name || "Die persoon";
			if (user.relation === "friend") return ["Al vrienden", `Jij en ${name} zijn al vrienden.`];
			if (user.relation === "sent") return ["Verzoek al gestuurd", `${name} moet je verzoek nog aanvaarden.`];
			if (user.relation === "incoming") {
				// die persoon vroeg jou al, dus scannen = aanvaarden
				await api(`/friends/${user.id}/accept`, { method: "POST" });
				return ["Jullie zijn vrienden", `${name} had jou al een verzoek gestuurd. Jullie zijn nu vrienden.`];
			}
			await api(`/friends/${user.id}`, { method: "POST" });
			return ["Verzoek gestuurd", `${name} krijgt je vriendschapsverzoek.`];
		} catch (error) {
			if (error.status === 409) return ["Verzoek al gestuurd", "Er is al een verzoek, of jullie zijn al vrienden."];
			return ["Dat lukte niet", "Probeer het later opnieuw."];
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
						{code && mode === "qr" && (
							<View style={styles.qrBox} accessible accessibilityLabel={`QR-code van jouw code ${code}`}>
								<QRCode value={code} size={240} />
							</View>
						)}
						{code && <Text style={styles.code}>{code}</Text>}
						{!code && !codeFailed && <ActivityIndicator size="large" color="#1EFF00" />}
						{!code && codeFailed && <Text style={styles.codeText}>Kan je code niet laden. Controleer je verbinding.</Text>}
						<Text style={styles.codeText}>Deel je code of laat vrienden je QR-code scannen.</Text>
						<View style={styles.qrButtons}>
							<Button
								label="Mijn QR"
								icon={<Ionicons name="qr-code" size={20} color="#FFFFFF" />}
								onPress={() => setMode(mode === "qr" ? null : "qr")}
								style={styles.qrButton}
							/>
							<Button
								label="Scan QR"
								icon={<Ionicons name="scan" size={20} color="#FFFFFF" />}
								onPress={mode === "scan" ? () => setMode(null) : startScan}
								style={styles.qrButton}
							/>
						</View>

						{mode === "scan" && !permission && <ActivityIndicator size="large" color="#1EFF00" />}
						{mode === "scan" && permission?.granted && (
							<>
								<View style={styles.camera}>
									<CameraView
										style={StyleSheet.absoluteFill}
										facing="back"
										barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
										onBarcodeScanned={scanned}
									/>
								</View>
								<Text style={styles.codeText}>{scanText ?? "Richt je camera op de QR-code van een vriend."}</Text>
							</>
						)}
						{mode === "scan" && permission && !permission.granted && permission.canAskAgain && (
							<>
								<Text style={styles.codeText}>UitX heeft je camera nodig om een QR-code te scannen.</Text>
								<Button label="Camera toestaan" onPress={requestPermission} style={styles.shareButton} />
							</>
						)}
						{mode === "scan" && permission && !permission.granted && !permission.canAskAgain && (
							<>
								<Text style={styles.codeText}>
									Je gaf UitX geen toegang tot je camera. Zet de camera aan in de instellingen van je gsm.
								</Text>
								<Button label="Naar instellingen" onPress={() => Linking.openSettings()} style={styles.shareButton} />
							</>
						)}

						{code && <Button label="Deel je code" variant="secondary" onPress={shareCode} style={styles.shareButton} />}
					</Animated.View>
				)}

				{searching && !done && <ActivityIndicator size="large" color="#1EFF00" style={styles.loading} />}

				{done &&
					result.users.map((user, index) => {
						const status = changed[user.id] ?? user.relation ?? "none";
						const path = `/friends/${user.id}`;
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
										<AvatarCircle uri={user.avatar_url} name={user.name} size={50} />
										<View style={styles.nameBox}>
											<Text style={styles.name} numberOfLines={1}>
												{user.name}
											</Text>
											{status === "sent" && (
												<Animated.Text entering={FadeIn.duration(200)} style={styles.sentText}>
													Verzoek verstuurd
												</Animated.Text>
											)}
										</View>
									</Pressable>
									{/* Nieuwe key bij elke status: de knop komt zacht opnieuw binnen. */}
									<Animated.View key={status} entering={FadeIn.duration(200)}>
										{status === "none" && (
											<Pill label="Toevoegen" onPress={() => change(user, status, "sent", path, "POST")} />
										)}
										{status === "sent" && (
											<Pill
												label="Annuleren"
												outline
												onPress={() => change(user, status, "none", path, "DELETE")}
											/>
										)}
										{status === "friend" && <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />}
									</Animated.View>
								</View>
								{status === "incoming" && (
									<Animated.View entering={FadeIn.duration(200)} style={styles.pills}>
										<Pill
											label="Accepteren"
											onPress={() => change(user, status, "friend", `${path}/accept`, "POST")}
										/>
										<Pill
											label="Weigeren"
											outline
											onPress={() => change(user, status, "none", path, "DELETE")}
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
	qrButton: {
		flex: 1,
		paddingHorizontal: 12,
	},
	qrButtons: {
		flexDirection: "row",
		alignSelf: "stretch",
		gap: 8,
		marginTop: 8,
	},
	// wit vlak rond de qr, anders scant het slecht op de donkere achtergrond
	qrBox: {
		padding: 16,
		borderRadius: 15,
		backgroundColor: "#FFFFFF",
	},
	camera: {
		alignSelf: "stretch",
		aspectRatio: 1,
		borderRadius: 15,
		overflow: "hidden",
		backgroundColor: "#000000",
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
	nameBox: {
		flex: 1,
		marginLeft: 19,
		marginRight: 8,
	},
	name: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 18,
	},
	sentText: {
		color: "#1EFF00",
		fontFamily: "Poppins-Regular",
		fontSize: 14,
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
