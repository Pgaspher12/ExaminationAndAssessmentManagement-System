ALTER TABLE `users`
  MODIFY `role` ENUM(
    'Administrator',
    'Head Teacher',
    'Director of Studies',
    'Subject Teacher',
    'Class Teacher',
    'Student'
  ) NOT NULL;
