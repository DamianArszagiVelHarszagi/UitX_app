import SmallHeader from "@/components/smallheader";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
	getUseMyLocation,
	setUseMyLocationPref,
} from "@/lib/location-pref";
import {
	disableEventNotifications,
	enableEventNotifications,
	getEventNotificationsPref,
	hasNotificationPermission,
	setEventNotificationsPref,
} from "@/lib/notifications";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
	Alert,
	BackHandler,
	Linking,
	ScrollView,
	StyleSheet,
	Text,
	TouchableOpacity,
	useWindowDimensions,
	View,
} from "react-native";
import Animated, {
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

function RadioRow({ label, selected, onPress, isLast = false }) {
	return (
		<TouchableOpacity
			style={[styles.radioRow, isLast && styles.radioRowLast]}
			onPress={onPress}
			activeOpacity={0.8}
		>
			<Text style={styles.radioLabel}>{label}</Text>
			<View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
				{selected ? <View style={styles.radioInner} /> : null}
			</View>
		</TouchableOpacity>
	);
}

function Switch({ value, onChange, disabled = false }) {
	return (
		<TouchableOpacity
			style={[styles.switch, value && styles.switchOn]}
			onPress={() => !disabled && onChange(!value)}
			activeOpacity={0.8}
			disabled={disabled}
			accessibilityRole="switch"
			accessibilityState={{ checked: value }}
		>
			<View style={[styles.switchThumb, value && styles.switchThumbOn]} />
		</TouchableOpacity>
	);
}

export default function SettingsScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const { signOut } = useAuth();
	const [language, setLanguage] = useState("nl");
	const [notifications, setNotifications] = useState(true);
	const [updatingNotifications, setUpdatingNotifications] = useState(false);
	const [useLocation, setUseLocation] = useState(true);
	const [updatingLocation, setUpdatingLocation] = useState(false);
	const isClosingRef = useRef(false);
	const translateX = useSharedValue(width);

	useEffect(() => {
		api("/me")
			.then((me) => setLanguage(me.language ?? "nl"))
			.catch(() => null);
	}, []);

	useEffect(() => {
		let active = true;

		async function loadPrefs() {
			const [savedLocation, savedNotifications] = await Promise.all([
				getUseMyLocation(true),
				getEventNotificationsPref(true),
			]);

			let locationAllowed = savedLocation;
			if (savedLocation) {
				const { status } = await Location.getForegroundPermissionsAsync();
				locationAllowed = status === "granted";
				// alleen uit als ze echt nee zeiden, nog ni gevraagd is geen nee
				if (status === "denied") {
					await setUseMyLocationPref(false);
				}
			}

			let notificationsAllowed = savedNotifications;
			if (savedNotifications) {
				notificationsAllowed = await hasNotificationPermission();
				if (!notificationsAllowed) {
					await setEventNotificationsPref(false);
				}
			}

			if (active) {
				setUseLocation(locationAllowed);
				setNotifications(notificationsAllowed);
			}
		}

		loadPrefs();
		return () => {
			active = false;
		};
	}, []);

	useEffect(() => {
		isClosingRef.current = false;
		translateX.set(width);
		translateX.set(withTiming(0, { duration: 260 }));
	}, [width, translateX]);

	const animatedStyle = useAnimatedStyle(() => ({
		transform: [{ translateX: translateX.get() }],
	}));

	function navigateBack() {
		router.back();
	}

	function handleClose() {
		if (isClosingRef.current) return;
		isClosingRef.current = true;
		translateX.set(
			withTiming(width, { duration: 220 }, (finished) => {
				if (finished) scheduleOnRN(navigateBack);
			}),
		);
	}

	const onHardwareBack = useEffectEvent(() => {
		handleClose();
	});

	useEffect(() => {
		const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
			onHardwareBack();
			return true;
		});
		return () => subscription.remove();
	}, []);

	async function handleToggleNotifications(nextValue) {
		if (updatingNotifications) return;
		const previous = notifications;
		setUpdatingNotifications(true);

		try {
			if (!nextValue) {
				setNotifications(false);
				await disableEventNotifications();
				return;
			}

			const result = await enableEventNotifications();
			if (result.ok) {
				setNotifications(true);
			} else {
				setNotifications(false);
				Alert.alert(
					"Meldingen geweigerd",
					"Geef toestemming voor meldingen om herinneringen voor events te ontvangen.",
					result.canAskAgain
						? [{ text: "OK" }]
						: [
								{ text: "Annuleren", style: "cancel" },
								{
									text: "Open instellingen",
									onPress: () => Linking.openSettings(),
								},
							],
				);
			}
		} catch {
			setNotifications(previous);
			Alert.alert(
				"Niet gelukt",
				"Je meldingsvoorkeur kon niet worden bijgewerkt. Probeer het opnieuw.",
			);
		} finally {
			setUpdatingNotifications(false);
		}
	}

	async function handleToggleLocation(nextValue) {
		if (updatingLocation) return;

		if (!nextValue) {
			setUseLocation(false);
			await setUseMyLocationPref(false);
			return;
		}

		setUpdatingLocation(true);
		try {
			const { status, canAskAgain } =
				await Location.requestForegroundPermissionsAsync();

			if (status === "granted") {
				setUseLocation(true);
				await setUseMyLocationPref(true);
			} else {
				setUseLocation(false);
				await setUseMyLocationPref(false);
				Alert.alert(
					"Locatie geweigerd",
					"Geef toegang tot je locatie om activiteiten in de buurt te ontdekken.",
					canAskAgain
						? [{ text: "OK" }]
						: [
								{ text: "Annuleren", style: "cancel" },
								{
									text: "Open instellingen",
									onPress: () => Linking.openSettings(),
								},
							],
				);
			}
		} catch {
			setUseLocation(false);
			await setUseMyLocationPref(false);
		} finally {
			setUpdatingLocation(false);
		}
	}

	function chooseLanguage(code) {
		setLanguage(code);
		api("/me", { method: "PATCH", body: { language: code } }).catch(() => null);
	}

	async function handleLogout() {
		// De backend wist de token en het push-token. Lukt dat niet, dan loggen we toch uit.
		await api("/logout", { method: "POST" }).catch(() => null);
		await signOut();
		router.replace("/login");
	}

	return (
		<Animated.View style={[styles.screen, animatedStyle]}>
			<SmallHeader
				title="Instellingen"
				titleSize={36}
				backButton
				onBack={handleClose}
			/>

			<ScrollView
				style={styles.scroll}
				contentContainerStyle={[styles.content, { paddingBottom: 108 + insets.bottom }]}
				showsVerticalScrollIndicator={false}
			>
				<Text style={styles.sectionTitle}>Taal</Text>
				<View style={[styles.card, styles.languageCard]}>
					<RadioRow label="Nederlands" selected={language === "nl"} onPress={() => chooseLanguage("nl")} />
					<RadioRow label="Français" selected={language === "fr"} onPress={() => chooseLanguage("fr")} />
					<RadioRow label="English" selected={language === "en"} onPress={() => chooseLanguage("en")} isLast />
				</View>

				<Text style={styles.sectionTitle}>Notificaties</Text>
				<View style={[styles.card, styles.notificationCard]}>
					<View style={styles.notificationText}>
						<Text style={styles.notificationTitle}>Notifications for events</Text>
						<Text style={styles.notificationSubtitle}>Get a reminder before an events</Text>
					</View>
					<Switch
						value={notifications}
						onChange={handleToggleNotifications}
						disabled={updatingNotifications}
					/>
				</View>

				<Text style={styles.sectionTitle}>Locatie</Text>
				<View style={styles.card}>
					<View style={styles.locationRow}>
						<View style={styles.locationText}>
							<Text style={styles.locationTitle}>Use my location</Text>
							<Text style={styles.locationSubtitle}>To help discover events nearby</Text>
						</View>
						<Switch
							value={useLocation}
							onChange={handleToggleLocation}
							disabled={updatingLocation}
						/>
					</View>
					{/* Er is nog maar één stad, dus geen keuzelijst. */}
					<View style={styles.cityRow}>
						<Text style={styles.cityLabel}>Default city</Text>
						<View style={styles.cityValueRow}>
							<Text style={styles.cityValue}>Brussel</Text>
							<Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
						</View>
					</View>
				</View>
			</ScrollView>

			<View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }] }>
				<TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.85}>
					<Text style={styles.logoutText}>Uitloggen</Text>
				</TouchableOpacity>
			</View>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: "#3B3B40",
	},
	scroll: {
		flex: 1,
	},
	content: {
		paddingHorizontal: 16,
	},
	sectionTitle: {
		fontFamily: "Reservation-Wide",
		fontWeight: "bold",
		fontSize: 20,
		color: "#FFFFFF",
		marginBottom: 13,
	},
	card: {
		backgroundColor: "#2E0F78",
		borderRadius: 17,
		marginHorizontal: 4,
		overflow: "hidden",
	},
	languageCard: {
		marginBottom: 34,
	},
	radioRow: {
		height: 56,
		marginHorizontal: 17,
		borderBottomWidth: 1,
		borderBottomColor: "#FFFFFF",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	radioRowLast: {
		borderBottomWidth: 0,
	},
	radioLabel: {
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		color: "#FFFFFF",
	},
	radioOuter: {
		width: 22,
		height: 22,
		borderRadius: 11,
		borderWidth: 2,
		borderColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	radioOuterSelected: {
		backgroundColor: "transparent",
	},
	radioInner: {
		width: 10,
		height: 10,
		borderRadius: 5,
		backgroundColor: "#1EFF00",
	},
	notificationCard: {
		height: 72,
		marginBottom: 51,
		paddingLeft: 17,
		paddingRight: 15,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	notificationText: {
		flex: 1,
		gap: 3,
	},
	notificationTitle: {
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		color: "#FFFFFF",
	},
	notificationSubtitle: {
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		color: "#FFFFFF",
	},
	switch: {
		width: 52,
		height: 24,
		borderRadius: 12,
		backgroundColor: "#9A9A9A",
		padding: 4,
		justifyContent: "center",
	},
	switchOn: {
		backgroundColor: "#1EFF00",
	},
	switchThumb: {
		width: 16,
		height: 16,
		borderRadius: 8,
		backgroundColor: "#FFFFFF",
	},
	switchThumbOn: {
		alignSelf: "flex-end",
	},
	locationRow: {
		height: 73,
		paddingLeft: 17,
		paddingRight: 15,
		borderBottomWidth: 1,
		borderBottomColor: "#FFFFFF",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	locationText: {
		flex: 1,
		gap: 3,
		paddingRight: 12,
	},
	locationTitle: {
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		color: "#FFFFFF",
	},
	locationSubtitle: {
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		color: "#FFFFFF",
	},
	cityRow: {
		height: 56,
		paddingLeft: 17,
		paddingRight: 14,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	cityLabel: {
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		color: "#FFFFFF",
	},
	cityValueRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 5,
	},
	cityValue: {
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		color: "#FFFFFF",
	},
	bottomBar: {
		position: "absolute",
		bottom: 0,
		left: 0,
		right: 0,
		paddingTop: 12,
		paddingHorizontal: 20,
		backgroundColor: "#3B3B40",
	},
	logoutButton: {
		height: 54,
		borderRadius: 999,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	logoutText: {
		fontFamily: "Reservation-Wide",
		fontWeight: "bold",
		fontSize: 20,
		color: "#FFFFFF",
	},
});