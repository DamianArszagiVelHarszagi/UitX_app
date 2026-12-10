import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
	clamp,
	Extrapolation,
	interpolate,
	useAnimatedStyle,
	useSharedValue,
	withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { AvatarStack, Chip, Tag } from "@/components/ui";
import { photoUrl } from "@/lib/events";
import { colors, fonts } from "@/styles/colors";

// Swipe rechts = bewaren. Links doet niks. Na de swipe veert de kaart terug en blijft ze in de feed.
// De gesture en de useAnimatedStyle-functies draaien op de UI-thread, zo volgt de kaart je vinger zonder haperen.
// onSave zit in React-state en doet een fetch, dat moet op de JS-thread: daarom scheduleOnRN.
// hintX en hintY zijn de wiggles van eventfeed, apart van offset: zo tonen ze nooit "Bewaren" en bewaren ze nooit iets.
export default function SwipeCard({ event, onSave, hintX, hintY }) {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const offset = useSharedValue(0);
	// Na zoveel px staat de kaart op 12 graden. Verder gaat ze niet, en pas dan telt de swipe.
	const limit = width * 0.35;
	const saved = event.isSaved;

	const pan = usePanGesture({
		// al bewaard: kaart blijft stil, anders schuift ze weg onder de marker
		enabled: !saved,
		// Pas na 12 px naar rechts is het een swipe. Eerst 12 px op of neer: de swipe faalt en de feed scrolt.
		activeOffsetX: 12,
		failOffsetY: [-12, 12],
		// vinger neer (nog voor de 12 px): wiggles stoppen
		onBegin: () => {
			"worklet";
			hintX.set(withSpring(0));
			hintY.set(withSpring(0));
		},
		onUpdate: (e) => {
			"worklet";
			offset.set(clamp(e.translationX, 0, limit));
		},
		onDeactivate: (e) => {
			"worklet";
			// Losgelaten op het einde: bewaren. Hoe dan ook veert de kaart terug.
			if (!e.canceled && offset.get() >= limit) {
				scheduleOnRN(onSave);
			}
			offset.set(withSpring(0));
		},
	});

	const cardStyle = useAnimatedStyle(() => {
		"worklet";
		// bewaard: geen wiggle opzij, de pan staat daar toch uit
		const x = offset.get() + (saved ? 0 : hintX.get());
		const rotate = interpolate(x, [0, limit], [0, 12], Extrapolation.CLAMP);
		return { transform: [{ translateX: x }, { rotate: `${rotate}deg` }] };
	});

	// De badge komt pas op de laatste 8 px.
	const saveStyle = useAnimatedStyle(() => {
		"worklet";
		const progress = interpolate(offset.get(), [limit - 8, limit], [0, 1], Extrapolation.CLAMP);
		return { opacity: progress, transform: [{ scale: 0.8 + progress * 0.2 }] };
	});

	// op box en nie op de kaart, zodat "Bewaard" mee omhoog gaat
	const boxStyle = useAnimatedStyle(() => {
		"worklet";
		return { transform: [{ translateY: hintY.get() }] };
	});

	const place = [event.place, event.city].filter(Boolean).join(", ");
	const friends = event.friendsGoing.slice(0, 3);
	// "concert" -> "Concert"
	const category = event.category
		? event.category[0].toUpperCase() + event.category.slice(1)
		: null;
	// voor de schermlezer: titel, datum, plaats en of hij bewaard is
	const parts = [event.title, event.dateText, place];
	if (saved) parts.push("bewaard");
	const label = parts.filter(Boolean).join(", ");

	function openDetail() {
		router.push({ pathname: "/detail", params: { id: event.id } });
	}

	return (
		<Animated.View style={[styles.box, boxStyle]}>
			<GestureDetector gesture={pan}>
				<Animated.View style={[styles.card, cardStyle]}>
					{/* Tik op de kaart = detail. Begint de swipe, dan annuleert gesture-handler de tik. */}
					{/* Met een schermlezer kan je niet swipen: daarom "Bewaren" als actie op de kaart. */}
					<Pressable
						style={styles.fill}
						accessibilityRole="button"
						accessibilityLabel={label}
						accessibilityHint="Opent de details"
						accessibilityActions={[{ name: "activate" }, { name: "save", label: "Bewaren" }]}
						onAccessibilityAction={(e) => {
							if (e.nativeEvent.actionName === "save") onSave();
							else openDetail();
						}}
						onPress={openDetail}
					>
						{/* De hoek linksboven blijft vrij: publiq zet daar een AI-label van 32 px. */}
						<View style={styles.photoBox}>
							<Image
								source={photoUrl(event.photo, 1080, 1920)}
								style={styles.photo}
								contentFit="cover"
								transition={300}
							/>
							{category ? <Tag label={category} style={styles.tag} /> : null}
						</View>
						<View style={styles.info}>
							<Text style={styles.title} numberOfLines={2}>{event.title}</Text>
							<View style={styles.row}>
								<View style={styles.chips}>
									{event.dateText ? <Chip label={event.dateText} style={styles.chip} /> : null}
									{event.startTime ? <Chip label={event.startTime} style={styles.chip} /> : null}
									{place ? <Chip label={place} style={styles.chip} /> : null}
								</View>
								{friends.length > 0 ? (
									<AvatarStack
										uris={friends.map((friend) => friend.avatar)}
										names={friends.map((friend) => friend.name)}
										size={56}
									/>
								) : null}
							</View>
							<Text style={styles.organizer} numberOfLines={1}>
								{event.organizer ? `Door ${event.organizer}` : ""}
							</Text>
						</View>
					</Pressable>
				</Animated.View>
			</GestureDetector>
			{/* Rechtsboven (linksboven is voor het AI-label van publiq), buiten de kaart: draait niet mee. */}
			{/* "Bewaard" moet hier ook staan en nie in de kaart: na de swipe staat de kaart nog scheef */}
			{/* en half uit beeld als de state binnenkomt, dan kwam de marker van rechts terug ingeschoven. */}
			<View
				style={styles.badges}
				importantForAccessibility="no-hide-descendants"
				accessibilityElementsHidden
			>
				{saved ? (
					<View style={[styles.badge, styles.saved]}>
						<Ionicons name="heart" size={18} color={colors.white} />
						<Text style={[styles.badgeText, styles.savedText]}>Bewaard</Text>
					</View>
				) : (
					<Animated.View style={[styles.badge, saveStyle]}>
						<Ionicons name="heart" size={20} color={colors.white} />
						<Text style={styles.badgeText}>Bewaren</Text>
					</Animated.View>
				)}
			</View>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	box: {
		width: "100%",
		maxWidth: 450,
		flex: 1,
	},
	card: {
		flex: 1,
		backgroundColor: colors.purple,
		borderRadius: 12,
		overflow: "hidden",
	},
	fill: {
		flex: 1,
	},
	photoBox: {
		flex: 1,
	},
	photo: {
		flex: 1,
		backgroundColor: colors.purple,
	},
	tag: {
		position: "absolute",
		left: 24,
		bottom: 22,
	},
	badges: {
		position: "absolute",
		top: 16,
		right: 16,
		alignItems: "flex-end",
		pointerEvents: "none",
	},
	badge: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 46,
		paddingHorizontal: 20,
		borderRadius: 12,
		backgroundColor: colors.green,
	},
	badgeText: {
		fontFamily: fonts.title,
		fontSize: 18,
		color: colors.white,
	},
	saved: {
		height: 38,
		paddingHorizontal: 14,
	},
	savedText: {
		fontSize: 16,
	},
	info: {
		paddingTop: 20,
		paddingHorizontal: 24,
		paddingBottom: 16,
		gap: 10,
	},
	title: {
		fontFamily: fonts.title,
		fontSize: 24,
		lineHeight: 40,
		color: colors.white,
		marginBottom: 12,
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
	},
	chips: {
		flex: 1,
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 10,
	},
	chip: {
		maxWidth: "100%",
	},
	organizer: {
		height: 21,
		fontFamily: fonts.bodyBold,
		fontSize: 14,
		lineHeight: 21,
		color: colors.white,
	},
});
