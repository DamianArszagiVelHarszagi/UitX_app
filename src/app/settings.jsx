import SmallHeader from "@/components/smallheader";
import { useAuth } from "@/lib/auth";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
	BackHandler,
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

function Switch({ value, onChange }) {
	return (
		<TouchableOpacity
			style={[styles.switch, value && styles.switchOn]}
			onPress={() => onChange(!value)}
			activeOpacity={0.8}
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
	const [language, setLanguage] = useState("Nederlands");
	const [notifications, setNotifications] = useState(true);
	const [useLocation, setUseLocation] = useState(true);
	const isClosingRef = useRef(false);
	const translateX = useSharedValue(width);

	useEffect(() => {
		isClosingRef.current = false;
		translateX.value = width;
		translateX.value = withTiming(0, { duration: 260 });
	}, [width, translateX]);

	const animatedStyle = useAnimatedStyle(() => ({
		transform: [{ translateX: translateX.value }],
	}));

	function navigateBack() {
		router.back();
	}

	function handleClose() {
		if (isClosingRef.current) return;
		isClosingRef.current = true;
		translateX.value = withTiming(width, { duration: 220 }, (finished) => {
			if (finished) scheduleOnRN(navigateBack);
		});
	}

	useEffect(() => {
		const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
			handleClose();
			return true;
		});
		return () => subscription.remove();
	}, [width]);

	async function handleLogout() {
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
				<View style={styles.card}>
					<RadioRow label="Nederlands" selected={language === "Nederlands"} onPress={() => setLanguage("Nederlands")} />
					<RadioRow label="Français" selected={language === "Français"} onPress={() => setLanguage("Français")} />
					<RadioRow label="English" selected={language === "English"} onPress={() => setLanguage("English")} isLast />
				</View>

				<Text style={styles.sectionTitle}>Notificaties</Text>
				<View style={[styles.card, styles.notificationCard]}>
					<View style={styles.notificationText}>
						<Text style={styles.notificationTitle}>Notifications for events</Text>
						<Text style={styles.notificationSubtitle}>Get a reminder before an events</Text>
					</View>
					<Switch value={notifications} onChange={setNotifications} />
				</View>

				<Text style={styles.sectionTitle}>Locatie</Text>
				<View style={[styles.card, styles.locationCard]}>
					<View style={styles.locationRow}>
						<View style={styles.locationText}>
							<Text style={styles.locationTitle}>Use my location</Text>
							<Text style={styles.locationSubtitle}>To help discover events nearby</Text>
						</View>
						<Switch value={useLocation} onChange={setUseLocation} />
					</View>
					<TouchableOpacity style={styles.cityRow} activeOpacity={0.8}>
						<Text style={styles.cityLabel}>Default city</Text>
						<Text style={styles.cityValue}>Brussel  ›</Text>
					</TouchableOpacity>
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
		paddingHorizontal: 20,
	},
	sectionTitle: {
		fontFamily: "Reservation-Wide",
		fontWeight: "bold",
		fontSize: 20,
		color: "#FFFFFF",
		marginBottom: 16,
	},
	card: {
		backgroundColor: "#2E0F78",
		borderRadius: 17,
		marginBottom: 26,
		overflow: "hidden",
	},
	radioRow: {
		height: 76,
		marginHorizontal: 20,
		borderBottomWidth: 2,
		borderBottomColor: "#FFFFFF",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	radioRowLast: {
		borderBottomWidth: 0,
	},
	radioLabel: {
		fontFamily: "Roboto",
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
		minHeight: 72,
		paddingHorizontal: 20,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	notificationText: {
		flex: 1,
		gap: 4,
	},
	notificationTitle: {
		fontFamily: "Roboto",
		fontSize: 16,
		color: "#FFFFFF",
	},
	notificationSubtitle: {
		fontFamily: "Roboto",
		fontSize: 16,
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
	locationCard: {
		height: 129,
	},
	locationRow: {
		height: 64,
		minHeight: 64,
		marginHorizontal: 20,
		borderBottomWidth: 2,
		borderBottomColor: "#FFFFFF",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	locationText: {
		flex: 1,
		gap: 6,
		paddingRight: 12,
	},
	locationTitle: {
		fontFamily: "Roboto",
		fontSize: 16,
		color: "#FFFFFF",
	},
	locationSubtitle: {
		fontFamily: "Roboto",
		fontSize: 16,
		color: "#FFFFFF",
	},
	cityRow: {
		height: 65,
		marginHorizontal: 20,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	cityLabel: {
		fontFamily: "Roboto",
		fontSize: 16,
		color: "#FFFFFF",
	},
	cityValue: {
		fontFamily: "Roboto",
		fontSize: 16,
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