-- Keep existing private bucket controls and the six million byte file limit.
update storage.buckets
set allowed_mime_types = array_append(array_append(array_remove(array_remove(allowed_mime_types, 'video/mp4'), 'video/webm'), 'video/mp4'), 'video/webm')
where id = 'dear-tomorrow-private' and allowed_mime_types is not null;
