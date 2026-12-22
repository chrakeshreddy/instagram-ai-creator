
import os
import random

# Telugu AI Cartoon Story Generator

STORY_FOLDER = "stories"

def generate_story(topic="Friendship"):

    stories = {
        "Friendship": [
            "ఒక అందమైన గ్రామంలో చింటూ అనే చిన్న కుందేలు ఉండేది.",
            "చింటూకి మిట్టు అనే చిలుక మంచి స్నేహితుడు.",
            "ఒకరోజు మిట్టు అడవిలో దారి తప్పిపోయింది.",
            "చింటూ తన స్నేహితుడిని వెతకడానికి అడవిలోకి వెళ్ళాడు.",
            "చివరికి మిట్టుని కనుగొని ఇంటికి తీసుకొచ్చాడు.",
            "వాళ్ళిద్దరూ ఎప్పటికీ మంచి స్నేహితులుగా ఉన్నారు."
        ],

        "Honesty": [
            "ఒక గ్రామంలో రాము అనే చిన్న బాలుడు ఉండేవాడు.",
            "ఒకరోజు అతనికి దారిలో ఒక డబ్బుల సంచి కనిపించింది.",
            "రాము ఆ సంచిని తన దగ్గర ఉంచుకోకుండా యజమాని కోసం వెతికాడు.",
            "చివరికి ఆ సంచి ఒక వృద్ధుడిదని తెలుసుకున్నాడు.",
            "రాము సంచిని తిరిగి ఇచ్చాడు.",
            "వృద్ధుడు రాము నిజాయితీని మెచ్చుకున్నాడు."
        ],

        "Kindness": [
            "ఒక అడవిలో బుజ్జి అనే చిన్న జింక ఉండేది.",
            "ఒకరోజు దానికి ఆకలితో ఉన్న చిన్న పక్షి కనిపించింది.",
            "బుజ్జి ఆ పక్షికి పండ్లు తీసుకొచ్చింది.",
            "పక్షి చాలా సంతోషించింది.",
            "ఆ రోజు నుంచి అవి మంచి స్నేహితులయ్యాయి.",
            "ఇతరులకు సహాయం చేయడం ఎంతో మంచి గుణమని బుజ్జి తెలుసుకుంది."
        ]
    }

    topic = topic.title()

    if topic not in stories:
        topic = "Friendship"

    story = stories[topic]

    title = f"మన తెలుగు చిన్న కథ - {topic}"

    complete_story = title + "\n\n"

    for sentence in story:
        complete_story += sentence + "\n"

    complete_story += "\nనీతి: మంచి పనులు ఎప్పుడూ మంచి ఫలితాలను ఇస్తాయి."

    os.makedirs(STORY_FOLDER, exist_ok=True)

    filename = os.path.join(
        STORY_FOLDER,
        "latest_story.txt"
    )

    with open(filename, "w", encoding="utf-8") as file:
        file.write(complete_story)

    print("\nStory Generated Successfully!\n")
    print(complete_story)
    print("\nSaved in:", filename)

    return complete_story


if __name__ == "__main__":

    print("TELUGU AI CARTOON STORY CREATOR")

    print("\nChoose Story Type:")
    print("1. Friendship")
    print("2. Honesty")
    print("3. Kindness")

    choice = input("\nEnter choice (1/2/3): ")

    topics = {
        "1": "Friendship",
        "2": "Honesty",
        "3": "Kindness"
    }

    selected_topic = topics.get(choice, "Friendship")

    generate_story(selected_topic)

