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
					<Image
						source={{ uri: event.image_url }}
						style={styles.heroImage}
						contentFit="cover"
					/>

					<LinearGradient
						colors={[
							"rgba(217, 217, 217, 0.01)",
							"rgba(52, 12, 127, 0.55)",
							"rgba(52, 12, 127, 0.92)",
							"#340C7F",
						]}
						locations={[0, 0.52, 0.84, 1]}
						style={styles.heroGradient}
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
							<Ionicons name="time-outline" size={14} color="#FFFFFF" />
							<Text style={styles.pillText}>{event.time}</Text>
						</View>
					</View>
				</View>

				{/* Event titel & metadata */}
				<View style={styles.bodyContainer}>
					<Text style={styles.title}>{event.title}</Text>

					<View style={styles.metaGrid}>
						<View style={styles.metaRow}>
							<View style={styles.metaGroup}>
								<Ionicons name="calendar-outline" size={20} color="#FFFFFF" />
								<View style={styles.metaPill}>
									<Text style={styles.pillText}>{event.date}</Text>
								</View>
							</View>

							{event.age_label ? (
								<View style={styles.metaGroup}>
									<Ionicons name="person-outline" size={20} color="#FFFFFF" />
									<View style={styles.metaPill}>
										<Text style={styles.pillText}>{event.age_label}</Text>
									</View>
								</View>
							) : null}
						</View>

						<View style={styles.metaRow}>
							<View style={styles.metaGroup}>
								<Ionicons name="location-outline" size={20} color="#FFFFFF" />
								<View style={styles.metaPill}>
									<Text style={styles.pillText}>{event.location}</Text>
								</View>
							</View>

							<View style={styles.metaGroup}>
								<Ionicons name="pricetag-outline" size={20} color="#FFFFFF" />
								<View style={styles.metaPill}>
									<Text style={styles.pillText}>{event.price}</Text>
								</View>
							</View>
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
		width: "100%",
		height: "100%",
		borderBottomLeftRadius: 30,
		borderBottomRightRadius: 30,
	},
	heroGradient: {
		...StyleSheet.absoluteFillObject,
	},
	backButton: {
		position: "absolute",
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
		borderRadius: 10,
	},
	metaPill: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: "#2E0F78",
		paddingHorizontal: 16,
		paddingVertical: 9,
		borderRadius: 10,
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
		paddingTop: 25,
		fontFamily: "Reservation-Wide",
		fontWeight: "bold",
		fontSize: 22,
		color: "#FFFFFF",
		lineHeight: 28,
		marginBottom: 16,
	},
	metaGrid: {
		gap: 12,
		marginBottom: 22,
	},
	metaRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 16,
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
		marginBottom: 10,
	},
	descriptionBlock: {
		gap: 12,
		marginBottom: 14,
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
		marginBottom: 24,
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