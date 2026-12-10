import { AvatarStack, Button } from "@/components/ui";
import { api } from "@/lib/api";
import { photoUrl, toEvent } from "@/lib/events";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Linking,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TouchableOpacity,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// HTML-codes uit de beschrijvingen van publiq.
const htmlCodes = {
	nbsp: " ", amp: "&", quot: "\"", apos: "'", lt: "<", gt: ">",
	lsquo: "\u2018", rsquo: "\u2019", ldquo: "\u201C", rdquo: "\u201D",
	laquo: "\u00AB", raquo: "\u00BB", hellip: "\u2026", ndash: "\u2013", mdash: "\u2014",
	euro: "\u20AC", copy: "\u00A9", deg: "\u00B0", middot: "\u00B7", bull: "\u2022",
	agrave: "\u00E0", aacute: "\u00E1", acirc: "\u00E2", auml: "\u00E4", aring: "\u00E5",
	ccedil: "\u00E7", egrave: "\u00E8", eacute: "\u00E9", ecirc: "\u00EA", euml: "\u00EB",
	igrave: "\u00EC", iacute: "\u00ED", icirc: "\u00EE", iuml: "\u00EF", ntilde: "\u00F1",
	ograve: "\u00F2", oacute: "\u00F3", ocirc: "\u00F4", ouml: "\u00F6",
	ugrave: "\u00F9", uacute: "\u00FA", ucirc: "\u00FB", uuml: "\u00FC",
	Agrave: "\u00C0", Eacute: "\u00C9", Egrave: "\u00C8", Ecirc: "\u00CA", Euml: "\u00CB",
	Ccedil: "\u00C7", Ouml: "\u00D6", Uuml: "\u00DC", Auml: "\u00C4", Iuml: "\u00CF",
};

// De beschrijving van publiq is HTML: tags weg, alinea's apart.
function paragraphsOf(html) {
	return (html ?? "")
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<\/p>/gi, "\n\n")
		.replace(/<[^>]+>/g, "")
		.replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
		.replace(/&#(\d+);/g, (_, number) => String.fromCodePoint(Number(number)))
		.replace(/&([a-z]+);/gi, (code, name) => htmlCodes[name] ?? code)
		.split(/\n\s*\n/)
		.map((paragraph) => paragraph.trim())
		.filter(Boolean);
}

// typicalAgeRange van publiq: "12-18", "18-" of "-" (alle leeftijden).
function ageLabel(range) {
	if (!range) return null;
	const [from, to] = range.split("-");
	if (!to) return from && from !== "0" ? `${from}+` : "Alle leeftijden";
	return `${from || 0}-${to} jaar`;
}

export default function DetailScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	// ask komt van een pushmelding (_layout.jsx): "check_in" of "rate", anders geen vraag
	const { id, ask } = useLocalSearchParams();

	const [event, setEvent] = useState(null);
	const [loadError, setLoadError] = useState(null);
	const [isSaved, setIsSaved] = useState(false);
	const [isGoing, setIsGoing] = useState(false);
	const [question, setQuestion] = useState(ask);
	const [stars, setStars] = useState(0);

	useEffect(() => {
		api(`/events/${id}`)
			.then((json) => {
				setEvent(toEvent(json));
				// apart, my_status is "going" als je allebei hebt en dan stond het hartje leeg
				setIsSaved(json.is_saved ?? false);
				setIsGoing(json.is_going ?? false);
			})
			.catch(setLoadError);
	}, [id]);

	// Eerst tonen, dan naar de backend. Lukt het niet, dan terug zoals het was.
	async function toggle(action, isOn, setOn) {
		setOn(!isOn);
		try {
			await api(`/events/${id}/${action}`, { method: isOn ? "DELETE" : "POST" });
		} catch (error) {
			setOn(isOn);
			Alert.alert("Niet gelukt", error.message);
		}
	}

	async function checkIn() {
		try {
			await api(`/events/${id}/check-in`, { method: "POST" });
			// de backend zet je bij inchecken ook op going
			setIsGoing(true);
			setQuestion(null);
			Alert.alert("Ingecheckt", "Je vrienden zien dat je er bent.");
		} catch (error) {
			Alert.alert("Inchecken niet gelukt", error.message);
		}
	}

	async function sendRating() {
		try {
			await api(`/events/${id}/rate`, { method: "POST", body: { rating: stars } });
			setQuestion(null);
			Alert.alert("Bedankt!", "Je score is verstuurd.");
		} catch (error) {
			Alert.alert("Versturen niet gelukt", error.message);
		}
	}

	const backButton = (
		<TouchableOpacity
			style={[styles.backButton, { top: Math.max(insets.top, 16) + 8 }]}
			onPress={() => router.back()}
			accessibilityLabel="Terug"
		>
			<Ionicons name="chevron-back" size={24} color="#FFFFFF" />
		</TouchableOpacity>
	);

	if (!event) {
		return (
			<View style={[styles.screen, styles.center]}>
				{backButton}
				{loadError ? (
					<Text style={[styles.descriptionText, styles.errorText]}>{loadError.message}</Text>
				) : (
					<ActivityIndicator color="#1EFF00" size="large" />
				)}
			</View>
		);
	}

	const category = event.category ? event.category[0].toUpperCase() + event.category.slice(1) : null;
	const age = ageLabel(event.age);
	const location = [event.place, event.city].filter(Boolean).join(", ");
	const paragraphs = paragraphsOf(event.description);

	return (
		<View style={styles.screen}>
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
						source={photoUrl(event.photo, 1080, 660)}
						style={StyleSheet.absoluteFill}
						contentFit="cover"
						transition={200}
					/>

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

					{backButton}

					{/* Categorie & tijd pills linksonder op foto */}
					<View style={styles.heroPillsRow}>
						{category ? (
							<View style={styles.heroPill}>
								<Text style={styles.pillText}>{category}</Text>
							</View>
						) : null}

						{event.startTime ? (
							<View style={styles.heroPill}>
								<Image
									source={require("@/assets/icons/clock_white.svg")}
									style={styles.pillIcon}
									contentFit="contain"
								/>
								<Text style={styles.pillText}>{event.startTime}</Text>
							</View>
						) : null}
					</View>
				</View>

				{/* Event titel & metadata */}
				<View style={styles.bodyContainer}>
					<Text style={styles.title}>{event.title}</Text>

					<View style={styles.metaGrid}>
						<View style={styles.metaRow}>
							{event.dateText ? (
								<View style={styles.metaPill}>
									<Image
										source={require("@/assets/icons/calendar_white.svg")}
										style={styles.pillIcon}
										contentFit="contain"
									/>
									<Text style={styles.pillText}>{event.dateText}</Text>
								</View>
							) : null}

							{age ? (
								<View style={styles.metaPill}>
									<Text style={styles.pillText}>{age}</Text>
								</View>
							) : null}
						</View>

						<View style={styles.metaRow}>
							{location ? (
								<View style={[styles.metaPill, styles.shrink]}>
									<Image
										source={require("@/assets/icons/pin_white.png")}
										style={styles.pillIcon}
										contentFit="contain"
									/>
									<Text style={[styles.pillText, styles.shrink]} numberOfLines={1}>{location}</Text>
								</View>
							) : null}

							{event.priceText ? (
								<View style={styles.metaPill}>
									<Text style={styles.pillText}>{event.priceText}</Text>
								</View>
							) : null}
						</View>
					</View>

					{/* Over deze activiteit */}
					<Text style={styles.sectionHeading}>Over deze activiteit</Text>

					<View style={styles.descriptionBlock}>
						{paragraphs.map((paragraph, index) => (
							<Text key={index} style={styles.descriptionText}>
								{paragraph}
							</Text>
						))}
						{event.organizer ? (
							<Text style={styles.descriptionText}>Organisatie: {event.organizer}</Text>
						) : null}
					</View>

					{event.ticketUrl ? (
						<TouchableOpacity
							style={styles.ticketRow}
							onPress={() => Linking.openURL(event.ticketUrl)}
							activeOpacity={0.8}
						>
							<Text style={styles.ticketPrefix}>{event.ticketLabel ?? "Koop tickets"} </Text>
							<Text style={styles.ticketLink}>{event.ticketUrl.replace(/^https?:\/\/(www\.)?/, "")}</Text>
						</TouchableOpacity>
					) : null}

					{/* Vrienden die al gaan */}
					<Text style={styles.sectionHeading}>Vrienden die al gaan</Text>

					{event.friendsGoing.length > 0 ? (
						<View style={styles.friendsRow}>
							{event.friendsGoing.map((friend) => (
								<View key={friend.id} style={styles.friendItem}>
									<AvatarStack uris={[friend.avatar]} names={[friend.name]} size={64} />
									<Text style={styles.friendName}>{friend.name}</Text>
								</View>
							))}
						</View>
					) : (
						<Text style={styles.descriptionText}>Nog geen vrienden die gaan.</Text>
					)}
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
					onPress={() => toggle("save", isSaved, setIsSaved)}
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
					onPress={() => toggle("going", isGoing, setIsGoing)}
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

			{/* Vraag van een pushmelding, ligt over de knoppen onderaan tot je antwoordt */}
			{question === "check_in" ? (
				<View style={[styles.askCard, { paddingBottom: Math.max(insets.bottom, 16) }]}>
					<Text style={styles.askTitle}>Ben je er?</Text>
					<Text style={styles.descriptionText}>Check in zodat je vrienden zien dat je er bent.</Text>
					<View style={styles.askButtons}>
						<Button label="Nee" variant="secondary" onPress={() => setQuestion(null)} style={styles.flex} />
						<Button label="Ja" onPress={checkIn} style={styles.flex} />
					</View>
				</View>
			) : null}

			{question === "rate" ? (
				<View style={[styles.askCard, { paddingBottom: Math.max(insets.bottom, 16) }]}>
					<Text style={styles.askTitle}>Hoe was het?</Text>
					{/* schermlezer: 1 element, veeg omhoog/omlaag voor meer/minder sterren (adjustable, reactnative.dev) */}
					<View
						style={styles.stars}
						accessible
						accessibilityRole="adjustable"
						accessibilityLabel="Score"
						accessibilityValue={{ min: 0, max: 5, now: stars, text: `${stars} van 5 sterren` }}
						accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
						onAccessibilityAction={(e) =>
							setStars(e.nativeEvent.actionName === "increment" ? Math.min(stars + 1, 5) : Math.max(stars - 1, 0))
						}
					>
						{[1, 2, 3, 4, 5].map((number) => (
							// nog eens op dezelfde ster = terug naar 0
							<Pressable key={number} onPress={() => setStars(stars === number ? 0 : number)} hitSlop={4}>
								<Ionicons name={number <= stars ? "star" : "star-outline"} size={40} color="#1EFF00" />
							</Pressable>
						))}
					</View>
					<Text style={styles.descriptionText}>{stars} van 5 sterren</Text>
					<View style={styles.askButtons}>
						<Button label="Later" variant="secondary" onPress={() => setQuestion(null)} style={styles.flex} />
						<Button label="Verstuur" onPress={sendRating} style={styles.flex} />
					</View>
				</View>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: "#3B3B40",
	},
	center: {
		alignItems: "center",
		justifyContent: "center",
	},
	shrink: {
		flexShrink: 1,
	},
	errorText: {
		paddingHorizontal: 20,
		textAlign: "center",
	},
	flex: {
		flex: 1,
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
		backgroundColor: "#340C7F",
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
		fontSize: 14,
		color: "#FFFFFF",
	},
	bodyContainer: {
		paddingHorizontal: 20,
	},
	title: {
		paddingTop: 26,
		fontFamily: "Reservation-Wide",
		fontSize: 24,
		color: "#FFFFFF",
		lineHeight: 30,
		marginBottom: 26,
	},
	metaGrid: {
		gap: 12,
	},
	metaRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
	},
	sectionHeading: {
		fontFamily: "Reservation-Wide",
		fontSize: 16,
		color: "#FFFFFF",
		marginTop: 26,
		marginBottom: 5,
	},
	descriptionBlock: {
		gap: 12,
	},
	descriptionText: {
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		lineHeight: 21,
		color: "#E5E5EA",
	},
	ticketRow: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		marginTop: 12,
	},
	ticketPrefix: {
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		color: "#E5E5EA",
	},
	ticketLink: {
		fontFamily: "Poppins-Bold",
		fontSize: 14,
		color: "#1EFF00",
	},
	friendsRow: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		gap: 18,
		marginTop: 4,
	},
	friendItem: {
		alignItems: "center",
		gap: 6,
	},
	friendName: {
		fontFamily: "Poppins-Bold",
		fontSize: 14,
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
		fontFamily: "Reservation-Wide",
		fontSize: 20,
	},
	goingCtaTextInactive: {
		color: "#FFFFFF",
	},
	goingCtaTextActive: {
		color: "#1EFF00",
	},
	askCard: {
		position: "absolute",
		bottom: 0,
		left: 0,
		right: 0,
		gap: 14,
		paddingHorizontal: 20,
		paddingTop: 24,
		borderTopLeftRadius: 30,
		borderTopRightRadius: 30,
		backgroundColor: "#340C7F",
	},
	askTitle: {
		fontFamily: "Reservation-Wide",
		fontSize: 24,
		color: "#FFFFFF",
	},
	askButtons: {
		flexDirection: "row",
		gap: 12,
		marginTop: 6,
	},
	stars: {
		flexDirection: "row",
		gap: 12,
	},
});
