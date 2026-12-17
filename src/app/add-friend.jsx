import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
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
import { colors, fonts } from "@/styles/colors";

function findCode(text) {
	return text.toUpperCase().match(/\bUITX-[A-Z0-9]{4}\b/)?.[0] ?? null;
}

export default function AddFriendScreen() {
	const [search, setSearch] = useState("");
	const [result, setResult] = useState({ query: "", users: [], failed: false });
	const [changed, setChanged] = useState({});
	const [refresh, setRefresh] = useState(0);
	const [code, setCode] = useState(null);
	const [codeFailed, setCodeFailed] = useState(false);
	const [mode, setMode] = useState(null);
	const [scanText, setScanText] = useState(null);
	const [permission, requestPermission, getPermission] = useCameraPermissions();
	const busy = useRef(false);

	const query = findCode(search) ?? search.trim();
	const searching = query.length >= 2;
	const done = searching && result.query === query;

	useEffect(() => {
		api("/me")
			.then((me) => setCode(me?.friend_code || null))
			.catch(() => setCodeFailed(true));
	}, []);

	useFocusEffect(
		useCallback(() => {
			setRefresh((count) => count + 1);
		}, []),
	);

	useEffect(() => {
		if (!searching) return;
		let ignore = false;
		const timer = setTimeout(() => {
			api(`/users?search=${encodeURIComponent(query)}`)
				.then((data) => {
					if (ignore) return;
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

	async function change(user, before, after, path, method) {
		setChanged((current) => ({ ...current, [user.id]: after }));
		try {
			await api(path, { method });
		} catch (error) {
			if (method === "DELETE" && error.status === 404) return;
			if (error.status === 409) {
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
				<Pressable
					style={styles.backButton}
					hitSlop={8}
					onPress={() => router.back()}
					accessibilityRole="button"
					accessibilityLabel="Terug"
				>
					<Image source={require("@/assets/icons/back_grey.svg")} style={styles.backIcon} contentFit="contain" />
				</Pressable>
				<View style={styles.search}>
					<Image source={require("@/assets/icons/search_green.svg")} style={styles.searchIcon} contentFit="contain" />
					<TextInput
						style={styles.searchInput}
						placeholder="Zoek op naam of code"
						placeholderTextColor="#999999"
						value={search}
						onChangeText={setSearch}
						autoCapitalize="none"
						autoCorrect={false}
					/>
				</View>

				{!searching && (
					<Animated.View entering={FadeIn.duration(250)} style={styles.codeBox}>
						<Text style={styles.codeLabel}>Jouw code</Text>
						{code && mode === "qr" && (
							<View style={styles.qrBox} accessible accessibilityLabel={`QR-code van jouw code ${code}`}>
								<QRCode value={code} size={240} />
							</View>
						)}
						{code && <Text style={styles.code}>{code}</Text>}
						{!code && !codeFailed && <ActivityIndicator size="large" color={colors.green} />}
						{!code && codeFailed && <Text style={styles.codeText}>Kan je code niet laden. Controleer je verbinding.</Text>}
						<Text style={styles.codeText}>Deel je code of laat vrienden je QR-code scannen.</Text>
						<View style={styles.buttons}>
							<Button
								label="Mijn QR"
								icon={<Ionicons name="qr-code" size={20} color={colors.textOnGreen} />}
								onPress={() => setMode(mode === "qr" ? null : "qr")}
								style={styles.flex}
							/>
							<Button
								label="Scan QR"
								icon={<Ionicons name="scan" size={20} color={colors.textOnGreen} />}
								onPress={mode === "scan" ? () => setMode(null) : startScan}
								style={styles.flex}
							/>
						</View>

						{mode === "scan" && !permission && <ActivityIndicator size="large" color={colors.green} />}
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
								<Button label="Camera toestaan" onPress={requestPermission} style={styles.wide} />
							</>
						)}
						{mode === "scan" && permission && !permission.granted && !permission.canAskAgain && (
							<>
								<Text style={styles.codeText}>
									Je gaf UitX geen toegang tot je camera. Zet de camera aan in de instellingen van je gsm.
								</Text>
								<Button label="Naar instellingen" onPress={() => Linking.openSettings()} style={styles.wide} />
							</>
						)}

						{code && <Button label="Deel je code" variant="secondary" onPress={shareCode} style={styles.wide} />}
					</Animated.View>
				)}

				{searching && !done && <ActivityIndicator size="large" color={colors.green} />}

				{done && (
					<View style={styles.list}>
						{result.users.map((user, index) => {
							const status = changed[user.id] ?? user.relation ?? "none";
							const path = `/friends/${user.id}`;
							return (
								<Animated.View
									key={user.id}
									style={styles.result}
									entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(250)}
								>
									<View style={styles.row}>
										<Pressable
											style={styles.main}
											onPress={() => router.push({ pathname: "/friend-profile", params: { id: user.id } })}
											disabled={status !== "friend"}
											accessibilityRole={status === "friend" ? "button" : undefined}
											accessibilityLabel={user.name}
										>
											<AvatarCircle uri={user.avatar_url} name={user.name} size={51} />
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
										<Animated.View key={status} entering={FadeIn.duration(200)}>
											{status === "none" && (
												<Pressable
													style={styles.addButton}
													onPress={() => change(user, status, "sent", path, "POST")}
													accessibilityRole="button"
													accessibilityLabel={`${user.name} toevoegen`}
												>
													<Image
														source={require("@/assets/icons/add_friend_grey.svg")}
														style={styles.addIcon}
														contentFit="contain"
													/>
												</Pressable>
											)}
											{status === "sent" && (
												<Pressable
													style={styles.cancelButton}
													onPress={() => change(user, status, "none", path, "DELETE")}
													accessibilityRole="button"
													accessibilityLabel="Verzoek annuleren"
												>
													<Image
														source={require("@/assets/icons/close_green.svg")}
														style={styles.cancelIcon}
														contentFit="contain"
													/>
												</Pressable>
											)}
											{status === "friend" && (
												<Image
													source={require("@/assets/icons/chevron_right_green.svg")}
													style={styles.chevron}
													contentFit="contain"
												/>
											)}
										</Animated.View>
									</View>
									{status === "incoming" && (
										<Animated.View entering={FadeIn.duration(200)} style={styles.buttons}>
											<Button
												label="Accepteren"
												onPress={() => change(user, status, "friend", `${path}/accept`, "POST")}
												style={styles.flex}
											/>
											<Button
												label="Weigeren"
												variant="secondary"
												onPress={() => change(user, status, "none", path, "DELETE")}
												style={styles.flex}
											/>
										</Animated.View>
									)}
								</Animated.View>
							);
						})}
					</View>
				)}

				{done && result.failed && <EmptyState title="Kan niet zoeken" text="Controleer je verbinding." />}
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
		gap: 32,
		paddingTop: 16,
		paddingBottom: 32,
	},
	flex: {
		flex: 1,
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
	codeBox: {
		alignItems: "center",
		gap: 16,
		padding: 24,
		borderRadius: 15,
		borderWidth: 1,
		borderColor: colors.green,
	},
	codeLabel: {
		color: colors.white,
		fontFamily: fonts.title,
		fontSize: 20,
	},
	code: {
		color: colors.green,
		fontFamily: fonts.title,
		fontSize: 32,
	},
	codeText: {
		color: colors.white,
		fontFamily: fonts.body,
		fontSize: 16,
		textAlign: "center",
	},
	wide: {
		alignSelf: "stretch",
	},
	buttons: {
		flexDirection: "row",
		alignSelf: "stretch",
		gap: 8,
	},
	qrBox: {
		padding: 16,
		borderRadius: 15,
		backgroundColor: colors.white,
	},
	camera: {
		alignSelf: "stretch",
		aspectRatio: 1,
		borderRadius: 15,
		overflow: "hidden",
		backgroundColor: colors.background,
	},
	list: {
		gap: 16,
	},
	result: {
		gap: 16,
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		gap: 16,
	},
	main: {
		flex: 1,
		flexDirection: "row",
		alignItems: "center",
		gap: 16,
	},
	nameBox: {
		flex: 1,
	},
	name: {
		color: colors.white,
		fontFamily: fonts.title,
		fontSize: 20,
		lineHeight: 30,
	},
	sentText: {
		color: colors.green,
		fontFamily: fonts.body,
		fontSize: 14,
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
	cancelButton: {
		width: 45,
		height: 45,
		borderRadius: 22.5,
		borderWidth: 1,
		borderColor: colors.green,
		alignItems: "center",
		justifyContent: "center",
	},
	cancelIcon: {
		width: 16,
		height: 16,
	},
	chevron: {
		width: 10,
		height: 17,
	},
});
