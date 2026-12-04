import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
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

const MOCK_EVENT_DETAILS = {
	1: {
		event_id: "1",
		title: "Scultori Fiamminghi. Vlaamse Beeldhouwers in Italië",
		category: "Expo",
		time: "15:30",
		date: "03/05/2026",
		age_label: "21+",
		location: "Anderlecht, Brussels",
		price: "€5",
		image_url:
			"https://images.unsplash.com/photo-1544967082-d9d25d867d66?auto=format&fit=crop&w=1000&q=80",
		description: [
			"In het najaar van 2026 belicht M voor het eerst de artistieke uitwisseling tussen Italië en de Lage Landen in de 16e eeuw. Met topstukken uit internationale musea vertelt de expo het boeiende verhaal van wederzijdse beïnvloeding, virtuoos vakmanschap en vernieuwingsdrang.",
			"Sculpturen, schilderijen, tekeningen en prenten tonen hoe kunstenaars uit de Lage Landen vanuit Italië hun stempel drukten op de vormentaal van de renaissance.",
		],
		ticket_label: "mleuven.be/scultori-fiamminghi",
		ticket_url: "https://www.mleuven.be",
		friends_going: [
			{
				id: "f1",
				name: "Ahmed",
				avatar: "https://i.pravatar.cc/150?img=12",
			},
			{
				id: "f2",
				name: "Abdoul",
				avatar: "https://i.pravatar.cc/150?img=15",
			},
			{
				id: "f3",
				name: "Momo",
				avatar: "https://i.pravatar.cc/150?img=33",
			},
		],
	},
};

export default function DetailScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const { id } = useLocalSearchParams();

	const event = MOCK_EVENT_DETAILS[id] || MOCK_EVENT_DETAILS["1"];

	const [isSaved, setIsSaved] = useState(false);
	const [isGoing, setIsGoing] = useState(false);

	const isClosingRef = useRef(false);
	const translateX = useSharedValue(width);

	useEffect(() => {
		isClosingRef.current = false;
		translateX.value = width;
		translateX.value = withTiming(0, { duration: 260 });
	}, [width, translateX]);

	const overlayAnimatedStyle = useAnimatedStyle(() => ({
		transform: [{ translateX: translateX.value }],
	}));

	function navigateBack() {
		router.back();
	}

	function handleClose() {
		if (isClosingRef.current) return;
		isClosingRef.current = true;

		translateX.value = withTiming(width, { duration: 220 }, (finished) => {
			if (finished) {
				scheduleOnRN(navigateBack);
			}
		});
	}

	useEffect(() => {
		const subscription = BackHandler.addEventListener(
			"hardwareBackPress",
			() => {
				handleClose();
				return true;
			}
		);

		return () => subscription.remove();
	}, [width]);

	function handleOpenTickets() {
		if (event.ticket_url) {
			Linking.openURL(event.ticket_url);
		}
	}

	return (
		<Animated.View style={[styles.screen, overlayAnimatedStyle]}>
			<ScrollView
				style={styles.scroll}
				contentContainerStyle={[
					styles.scrollContent,
					{ paddingBottom: 110 + insets.bottom },
				]}
				showsVerticalScrollIndicator={false}
			>
				{/* Hero afbeelding + overlay badges */}
				<View style={styles.heroContainer}>
					<View style={StyleSheet.absoluteFill}>
						<Image
							source={{ uri: event.image_url }}
							style={StyleSheet.absoluteFill}
							contentFit="cover"
						/>
					</View>

					<LinearGradient
						colors={[
							"rgba(52, 12, 127, 0)",
							"rgba(52, 12, 127, 0)",
							"rgba(52, 12, 127, 0.72)",
							"#340C7F",
						]}
						locations={[0, 0.28, 0.78, 1]}
						style={[StyleSheet.absoluteFill, { zIndex: 1 }]}
						pointerEvents="none"
					/>

					{/* Terugknop linksboven */}
					<TouchableOpacity
						style={[styles.backButton, { top: Math.max(insets.top, 16) + 8 }]}
						onPress={handleClose}
						accessibilityLabel="Terug"
					>
						<Ionicons name="chevron-back" size={24} color="#FFFFFF" />
					</TouchableOpacity>

					{/* Categorie & tijd pills linksonder op foto */}
					<View style={styles.heroPillsRow}>
						<View style={styles.heroPill}>
							<Text style={styles.pillText}>{event.category}</Text>
						</View>

						<View style={styles.heroPill}>
							<Image
								source={require("@/assets/icons/clock_white.svg")}
								style={styles.pillIcon}
								contentFit="contain"
							/>
							<Text style={styles.pillText}>{event.time}</Text>
						</View>
					</View>
				</View>

				{/* Event titel & metadata */}
				<View style={styles.bodyContainer}>
					<Text style={styles.title}>{event.title}</Text>

					<View style={styles.metaGrid}>
						<View style={styles.metaRow}>
							<View style={styles.metaPill}>
								<Image
									source={require("@/assets/icons/calendar_white.svg")}
									style={styles.pillIcon}
									contentFit="contain"
								/>
								<Text style={styles.pillText}>{event.date}</Text>
							</View>

							{event.age_label ? (
								<View style={styles.metaPill}>
									<Text style={styles.pillText}>{event.age_label}</Text>
								</View>
							) : null}
						</View>

						<View style={styles.metaRow}>
							<View style={styles.metaPill}>
								<Image
									source={require("@/assets/icons/pin_white.png")}
									style={styles.pillIcon}
									contentFit="contain"
								/>
								<Text style={styles.pillText}>{event.location}</Text>
							</View>

							{event.price ? (
								<View style={styles.metaPill}>
									<Text style={styles.pillText}>{event.price}</Text>
								</View>
							) : null}
						</View>
					</View>

					{/* Over deze activiteit */}
					<Text style={styles.sectionHeading}>Over deze activiteit</Text>

					<View style={styles.descriptionBlock}>
						{event.description.map((paragraph, index) => (
							<Text key={index} style={styles.descriptionText}>
								{paragraph}
							</Text>
						))}
					</View>

					{event.ticket_label ? (
						<TouchableOpacity
							style={styles.ticketRow}
							onPress={handleOpenTickets}
							activeOpacity={0.8}
						>
							<Text style={styles.ticketPrefix}>Koop tickets </Text>
							<Text style={styles.ticketLink}>{event.ticket_label}</Text>
						</TouchableOpacity>
					) : null}

					{/* Vrienden die al gaan */}
					<Text style={styles.sectionHeading}>Vrienden die al gaan</Text>

					<View style={styles.friendsRow}>
						{event.friends_going.map((friend) => (
							<View key={friend.id} style={styles.friendItem}>
								<Image
									source={{ uri: friend.avatar }}
									style={styles.friendAvatar}
									contentFit="cover"
								/>
								<Text style={styles.friendName}>{friend.name}</Text>
							</View>
						))}
					</View>
				</View>
			</ScrollView>

			{/* Vaste actieknoppen onderaan (geen bottom nav bar) */}
			<View
				style={[
					styles.bottomBar,
					{ paddingBottom: Math.max(insets.bottom, 16) },
				]}
			>
				<TouchableOpacity
					style={[styles.saveButton, isSaved && styles.saveButtonActive]}
					onPress={() => setIsSaved((prev) => !prev)}
					accessibilityLabel={isSaved ? "Verwijder uit opgeslagen" : "Opslaan"}
				>
					<Ionicons
						name={isSaved ? "heart" : "heart-outline"}
						size={26}
						color={isSaved ? "#1EFF00" : "#FFFFFF"}
					/>
				</TouchableOpacity>

				<TouchableOpacity
					style={[
						styles.goingCta,
						isGoing ? styles.goingCtaActive : styles.goingCtaInactive,
					]}
					onPress={() => setIsGoing((prev) => !prev)}
					activeOpacity={0.85}
				>
					<Text
						style={[
							styles.goingCtaText,
							isGoing
								? styles.goingCtaTextActive
								: styles.goingCtaTextInactive,
						]}
					>
						{isGoing ? "✓ Ik ga!" : "Ik ga!"}
					</Text>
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
	scrollContent: {
		flexGrow: 1,
	},
	heroContainer: {
		width: "100%",
		height: 330,
		position: "relative",
		overflow: "hidden",
		borderBottomLeftRadius: 30,
		borderBottomRightRadius: 30,
	},
	heroImage: {
		position: "absolute",
		inset: 0,
		width: "100%",
		height: "100%",
		zIndex: 0,
		borderBottomLeftRadius: 30,
		borderBottomRightRadius: 30,
	},
	heroGradient: {
		...StyleSheet.absoluteFillObject,
		zIndex: 1,
		elevation: 1,
	},
	backButton: {
		position: "absolute",
		zIndex: 2,
		left: 20,
		width: 42,
		height: 42,
		borderRadius: 21,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	heroPillsRow: {
		position: "absolute",
		zIndex: 2,
		bottom: 16,
		left: 20,
		flexDirection: "row",
		alignItems: "center",
		gap: 10,
	},
	heroPill: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: 5,
		backgroundColor: "#2E0F78",
		paddingHorizontal: 14,
		paddingVertical: 7,
		borderRadius: 5,
	},
	metaPill: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: 7,
		alignSelf: "flex-start",
		backgroundColor: "#2E0F78",
		paddingHorizontal: 16,
		paddingVertical: 9,
		borderRadius: 5,
	},
	pillIcon: {
		width: 18,
		height: 18,
	},
	pillText: {
		fontFamily: "Reservation-Wide",
		fontWeight: "bold",
		fontSize: 12,
		color: "#FFFFFF",
	},
	bodyContainer: {
		paddingHorizontal: 20,
	},
	title: {
		paddingTop: 26,
		fontFamily: "Reservation-Wide",
		fontWeight: "bold",
		fontSize: 24,
		color: "#FFFFFF",
		lineHeight: 30,
		marginBottom: 26,
	},
	metaGrid: {
		gap: 12,
		marginBottom: 0,
	},
	metaRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
	},
	metaGroup: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
	},
	sectionHeading: {
		fontFamily: "Reservation-Wide",
		fontWeight: "bold",
		fontSize: 16,
		color: "#FFFFFF",
		marginTop: 26,
		marginBottom: 5,
	},
	descriptionBlock: {
		gap: 12,
		marginBottom: 0,
	},
	descriptionText: {
		fontFamily: "Roboto",
		fontSize: 14,
		lineHeight: 21,
		color: "#E5E5EA",
	},
	ticketRow: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		marginBottom: 0,
	},
	ticketPrefix: {
		fontFamily: "Roboto",
		fontSize: 14,
		color: "#E5E5EA",
	},
	ticketLink: {
		fontFamily: "Roboto",
		fontWeight: "bold",
		fontSize: 14,
		color: "#1EFF00",
	},
	friendsRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 18,
		marginTop: 4,
	},
	friendItem: {
		alignItems: "center",
		gap: 6,
	},
	friendAvatar: {
		width: 64,
		height: 64,
		borderRadius: 32,
		backgroundColor: "#5A5A62",
		borderWidth: 1.5,
		borderColor: "#8E8E93",
	},
	friendName: {
		fontFamily: "Roboto",
		fontWeight: "bold",
		fontSize: 13,
		color: "#FFFFFF",
	},
	bottomBar: {
		position: "absolute",
		bottom: 0,
		left: 0,
		right: 0,
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
		paddingHorizontal: 20,
		paddingTop: 12,
		backgroundColor: "#3B3B40",
	},
	saveButton: {
		width: 54,
		height: 54,
		borderRadius: 27,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	saveButtonActive: {
		backgroundColor: "#3B3B40",
		borderWidth: 2,
		borderColor: "#1EFF00",
	},
	goingCta: {
		flex: 1,
		height: 54,
		borderRadius: 999,
		alignItems: "center",
		justifyContent: "center",
	},
	goingCtaInactive: {
		backgroundColor: "#1EFF00",
	},
	goingCtaActive: {
		backgroundColor: "#3B3B40",
		borderWidth: 2,
		borderColor: "#1EFF00",
	},
	goingCtaText: {
		fontFamily: "Roboto",
		fontWeight: "bold",
		fontSize: 20,
	},
	goingCtaTextInactive: {
		color: "#FFFFFF",
	},
	goingCtaTextActive: {
		color: "#1EFF00",
	},
});