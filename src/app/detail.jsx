import JoinButton from "@/components/joinbutton";
import { AvatarCircle, BottomPanel, Chip, Heart, Tag } from "@/components/ui";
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
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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

function ageLabel(range) {
	if (!range) return null;
	const [from, to] = range.split("-");
	if (!to) return from && from !== "0" ? `${from}+` : "Alle leeftijden";
	return `${from || 0}-${to} jaar`;
}

export default function DetailScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { id, ask } = useLocalSearchParams();

	const [event, setEvent] = useState(null);
	const [loadError, setLoadError] = useState(null);
	const [isSaved, setIsSaved] = useState(false);
	const [isGoing, setIsGoing] = useState(false);
	// ask gaat weg na sluiten, met de eerste waarde laden we niet opnieuw
	const [firstAsk] = useState(ask);
	const [step, setStep] = useState(null);
	const [panelOpen, setPanelOpen] = useState(false);
	const [stars, setStars] = useState(0);
	const [busy, setBusy] = useState(false);
	const [panelError, setPanelError] = useState(null);

	useEffect(() => {
		api(`/events/${id}`)
			.then((json) => {
				setEvent(toEvent(json));
				setIsSaved(json.is_saved ?? false);
				setIsGoing(json.is_going ?? false);

				// oude backend stuurt checked_in en rating nog niet
				const checkedIn = json.checked_in ?? false;
				const rating = json.rating ?? null;
				if (!firstAsk || rating !== null) return;

				setPanelOpen(true);
				if (checkedIn) {
					setStep("stars");
				} else if (firstAsk === "was_er") {
					// user tikte al "Ik was er" in de melding, dus meteen inchecken
					setStep("stars");
					setBusy(true);
					api(`/events/${id}/check-in`, { method: "POST" })
						.then(() => setIsGoing(true))
						.catch(() => {
							setStep("ask");
							setPanelError("Inchecken niet gelukt, probeer opnieuw.");
						})
						.finally(() => setBusy(false));
				} else {
					setStep("ask");
				}
			})
			.catch(setLoadError);
	}, [id, firstAsk]);

	useEffect(() => {
		if (step !== "thanks") return;
		const timer = setTimeout(() => setPanelOpen(false), 1500);
		return () => clearTimeout(timer);
	}, [step]);

	async function toggle(action, isOn, setOn) {
		setOn(!isOn);
		try {
			await api(`/events/${id}/${action}`, { method: isOn ? "DELETE" : "POST" });
		} catch (error) {
			setOn(isOn);
			Alert.alert("Niet gelukt", error.message);
		}
	}

	function closePanel() {
		setPanelOpen(false);
		router.setParams({ ask: undefined });
	}

	async function checkIn() {
		if (busy) return;
		setBusy(true);
		setPanelError(null);
		try {
			await api(`/events/${id}/check-in`, { method: "POST" });
			setIsGoing(true);
			setStep("stars");
		} catch {
			setPanelError("Inchecken niet gelukt, probeer opnieuw.");
		}
		setBusy(false);
	}

	async function sendRating() {
		if (busy) return;
		setBusy(true);
		setPanelError(null);
		try {
			await api(`/events/${id}/rate`, { method: "POST", body: { rating: stars } });
			setStep("thanks");
			router.setParams({ ask: undefined });
		} catch {
			setPanelError("Versturen niet gelukt, probeer opnieuw.");
		}
		setBusy(false);
	}

	const panels = {
		ask: { title: "Was je er?", clearLabel: "Nee", onClear: closePanel, applyLabel: "Ja, ik was er", onApply: checkIn },
		stars: { title: "Hoe was het?", clearLabel: "Later", onClear: closePanel, applyLabel: "Versturen", onApply: sendRating },
		thanks: { title: "Bedankt!", clearLabel: "Sluiten", onClear: closePanel, applyLabel: "Ok", onApply: closePanel },
	};

	const backButton = (
		<Pressable
			style={[styles.backButton, { top: Math.max(insets.top, 16) + 16 }]}
			onPress={() => router.back()}
			hitSlop={8}
			accessibilityRole="button"
			accessibilityLabel="Terug"
		>
			<Image source={require("@/assets/icons/back_grey.svg")} style={styles.backIcon} contentFit="contain" />
		</Pressable>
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
	const chipRows = [[event.dateText, event.startTime], [location], [age, event.priceText]]
		.map((row) => row.filter(Boolean))
		.filter((row) => row.length > 0);
	// onderbalk is 24 + 42 + bottomSpace hoog, scroll krijgt daar nog 32 bij
	const bottomSpace = Math.max(insets.bottom, 24);

	return (
		<View style={styles.screen}>
			<ScrollView
				style={styles.scroll}
				contentContainerStyle={[
					styles.scrollContent,
					{ paddingBottom: 98 + bottomSpace },
				]}
				showsVerticalScrollIndicator={false}
			>
				<View style={styles.heroContainer}>
					<Image
						source={photoUrl(event.photo, 1080, 930)}
						style={StyleSheet.absoluteFill}
						contentFit="cover"
						transition={200}
					/>

					<LinearGradient
						colors={["rgba(52, 12, 127, 0)", "#340C7F"]}
						locations={[0.4, 1]}
						style={StyleSheet.absoluteFill}
						pointerEvents="none"
					/>

					{backButton}

					{category ? <Tag label={category} style={styles.heroTag} /> : null}
				</View>

				<View style={styles.bodyContainer}>
					<Text style={styles.title}>{event.title}</Text>

					<View style={styles.chips}>
						{chipRows.map((row, index) => (
							<View key={index} style={styles.chipRow}>
								{row.map((label) => (
									<Chip key={label} label={label} style={styles.shrink} />
								))}
							</View>
						))}
					</View>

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
						<Pressable
							style={styles.ticket}
							onPress={() => Linking.openURL(event.ticketUrl)}
							hitSlop={8}
							accessibilityRole="link"
						>
							<Text style={styles.ticketText}>{event.ticketLabel ?? "Koop tickets"} 👉</Text>
						</Pressable>
					) : null}

					<Text style={styles.sectionHeading}>Vrienden die al gaan</Text>

					{event.friendsGoing.length > 0 ? (
						<View style={styles.friendsRow}>
							{event.friendsGoing.map((friend) => (
								<View key={friend.id} style={styles.friendItem}>
									<AvatarCircle uri={friend.avatar} name={friend.name} size={66} />
									<Text style={styles.friendName} numberOfLines={1}>{friend.name}</Text>
								</View>
							))}
						</View>
					) : (
						<Text style={styles.descriptionText}>Nog geen vrienden die gaan.</Text>
					)}
				</View>
			</ScrollView>

			<View style={[styles.bottomBar, { paddingBottom: bottomSpace }]}>
				<Heart saved={isSaved} onPress={() => toggle("save", isSaved, setIsSaved)} />
				<JoinButton going={isGoing} onPress={() => toggle("going", isGoing, setIsGoing)} style={styles.flex} />
			</View>

			{step ? (
				<BottomPanel visible={panelOpen} onClose={closePanel} {...panels[step]}>
					{step === "ask" ? (
						<Text style={styles.descriptionText}>
							Was je bij {event.title}? Dan kan je het daarna een score geven.
						</Text>
					) : null}

					{step === "stars" ? (
						<View style={styles.stars}>
							{[1, 2, 3, 4, 5].map((number) => (
								<Pressable
									key={number}
									onPress={() => setStars(stars === number ? 0 : number)}
									hitSlop={8}
									accessibilityRole="button"
									accessibilityLabel={number === 1 ? "1 ster" : `${number} sterren`}
									accessibilityState={{ selected: number <= stars }}
								>
									<Ionicons name={number <= stars ? "star" : "star-outline"} size={40} color="#1EFF00" />
								</Pressable>
							))}
						</View>
					) : null}

					{step === "thanks" ? <Text style={styles.descriptionText}>Je score is verstuurd.</Text> : null}

					{panelError ? <Text style={styles.descriptionText}>{panelError}</Text> : null}
				</BottomPanel>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: "#40404A",
	},
	center: {
		alignItems: "center",
		justifyContent: "center",
	},
	shrink: {
		flexShrink: 1,
	},
	errorText: {
		paddingHorizontal: 16,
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
		height: 346,
		overflow: "hidden",
		borderBottomLeftRadius: 30,
		borderBottomRightRadius: 30,
		backgroundColor: "#340C7F",
	},
	backButton: {
		position: "absolute",
		left: 16,
		width: 38,
		height: 38,
		borderRadius: 19,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	backIcon: {
		width: 11,
		height: 14,
	},
	heroTag: {
		position: "absolute",
		left: 16,
		bottom: 16,
	},
	bodyContainer: {
		paddingHorizontal: 16,
		paddingTop: 32,
	},
	title: {
		fontFamily: "Reservation-Wide",
		fontSize: 24,
		lineHeight: 30,
		color: "#FFFFFF",
		marginBottom: 16,
	},
	chips: {
		gap: 8,
	},
	chipRow: {
		flexDirection: "row",
		gap: 8,
	},
	sectionHeading: {
		fontFamily: "Reservation-Wide",
		fontSize: 20,
		lineHeight: 30,
		color: "#FFFFFF",
		marginTop: 32,
		marginBottom: 8,
	},
	descriptionBlock: {
		gap: 16,
	},
	descriptionText: {
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		lineHeight: 24,
		color: "#FFFFFF",
	},
	ticket: {
		alignSelf: "flex-start",
		marginTop: 16,
	},
	ticketText: {
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		lineHeight: 24,
		color: "#1EFF00",
		textDecorationLine: "underline",
	},
	friendsRow: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 16,
		// kop heeft al 8 onder, samen 16
		marginTop: 8,
	},
	friendItem: {
		alignItems: "center",
		gap: 8,
	},
	friendName: {
		maxWidth: 82,
		fontFamily: "Poppins-Regular",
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
		gap: 16,
		paddingHorizontal: 16,
		paddingTop: 24,
		borderTopLeftRadius: 20,
		borderTopRightRadius: 20,
		backgroundColor: "#40404A",
	},
	stars: {
		flexDirection: "row",
		gap: 16,
	},
});
