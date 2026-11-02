"""
ChromaDB Vector Store & Semantic Search Engine for DiscoveryOS Knowledge Base
"""

import os
import chromadb
from chromadb.config import Settings
from django.conf import settings

# Path for persistent vector storage
CHROMA_DATA_DIR = os.path.join(settings.BASE_DIR, 'data', 'chromadb')
os.makedirs(CHROMA_DATA_DIR, exist_ok=True)

# Initialize single PersistentClient instance
_chroma_client = None


def get_chroma_client():
    global _chroma_client
    if _chroma_client is None:
        _chroma_client = chromadb.PersistentClient(
            path=CHROMA_DATA_DIR,
            settings=Settings(anonymized_telemetry=False)
        )
    return _chroma_client


def get_project_collection(project_id: str):
    """
    Get or create a dedicated ChromaDB collection for a project.
    Collection names must start with a letter and contain only alphanumeric, underscores, or hyphens.
    """
    client = get_chroma_client()
    clean_id = str(project_id).replace('-', '_')
    collection_name = f"proj_{clean_id}"
    return client.get_or_create_collection(
        name=collection_name,
        metadata={"hnsw:space": "cosine"}
    )


def index_project_knowledge(project_id: str, items=None) -> int:
    """
    Generate embeddings and index KnowledgeItem records for a project into ChromaDB.
    """
    from knowledge.models import KnowledgeItem

    collection = get_project_collection(project_id)

    if items is None:
        items = KnowledgeItem.objects.filter(project_id=project_id)

    if not items:
        return 0

    documents = []
    metadatas = []
    ids = []

    for item in items:
        doc_id = str(item.id)
        doc_text = f"{item.title}\n\n{item.abstract or ''}".strip()
        authors_val = ", ".join(item.authors) if isinstance(item.authors, list) else str(item.authors or '')

        meta = {
            "item_type": str(item.item_type),
            "title": str(item.title)[:200],
            "doi_or_id": str(item.doi_or_id or ''),
            "published_date": str(item.published_date or ''),
            "source_url": str(item.source_url or ''),
            "authors": authors_val[:200],
            "citation_count": int(item.metadata.get('citationCount', 0) if isinstance(item.metadata, dict) else 0),
        }

        documents.append(doc_text)
        metadatas.append(meta)
        ids.append(doc_id)

    if ids:
        # upsert into ChromaDB
        collection.upsert(
            ids=ids,
            documents=documents,
            metadatas=metadatas
        )

    return len(ids)


def semantic_search_project(project_id: str, query: str, limit: int = 10) -> list[dict]:
    """
    Perform semantic vector similarity search across a project's knowledge base.
    Returns list of dicts with KnowledgeItem data, similarity_score, and distance.
    """
    from knowledge.models import KnowledgeItem
    from knowledge.serializers import KnowledgeItemSerializer

    clean_query = (query or '').strip()
    if not clean_query:
        # Return default items
        items = KnowledgeItem.objects.filter(project_id=project_id)[:limit]
        serializer = KnowledgeItemSerializer(items, many=True)
        return [
            {**item_data, 'similarity_score': 1.0, 'distance': 0.0}
            for item_data in serializer.data
        ]

    collection = get_project_collection(project_id)

    # Ensure collection has items
    if collection.count() == 0:
        index_project_knowledge(project_id)

    if collection.count() == 0:
        return []

    n_results = min(limit, collection.count())
    results = collection.query(
        query_texts=[clean_query],
        n_results=n_results,
        include=["documents", "metadatas", "distances"]
    )

    matched_ids = results['ids'][0] if results.get('ids') else []
    distances = results['distances'][0] if results.get('distances') else []

    if not matched_ids:
        return []

    # Map ID -> similarity score
    scores_by_id = {}
    for doc_id, dist in zip(matched_ids, distances):
        # In cosine distance space [0, 2], convert to similarity [0, 1]
        similarity = max(0.0, min(1.0, 1.0 - (dist / 2.0)))
        scores_by_id[doc_id] = {
            'similarity_score': round(similarity, 4),
            'distance': round(dist, 4)
        }

    # Fetch DB objects preserving similarity rank
    items_queryset = KnowledgeItem.objects.filter(id__in=matched_ids, project_id=project_id)
    items_by_id = {str(item.id): item for item in items_queryset}

    ranked_results = []
    for doc_id in matched_ids:
        if doc_id in items_by_id:
            item_obj = items_by_id[doc_id]
            serializer = KnowledgeItemSerializer(item_obj)
            item_data = dict(serializer.data)
            item_data['similarity_score'] = scores_by_id[doc_id]['similarity_score']
            item_data['distance'] = scores_by_id[doc_id]['distance']
            ranked_results.append(item_data)
    return ranked_results


def delete_project_collection(project_id: str) -> bool:
    """
    Delete the ChromaDB collection associated with a project.
    """
    try:
        client = get_chroma_client()
        clean_id = str(project_id).replace('-', '_')
        collection_name = f"proj_{clean_id}"
        client.delete_collection(name=collection_name)
        return True
    except Exception:
        return False

